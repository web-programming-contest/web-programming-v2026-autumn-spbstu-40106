
import http from 'node:http';
import process from 'node:process';
import {readFile, writeFile, rename} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

const data = new URL('./data/', import.meta.url);
const sessions = new Set();
const goods = JSON.parse(await readFile(new URL('goods.json', data), 'utf8'));
const ordersPath = process.env.ORDERS_FILE || new URL('orders.json', data);

let queue = Promise.resolve();

const readOrders = async () => JSON.parse(await readFile(ordersPath, 'utf8'));
const fail = (status, message) => Object.assign(new Error(message), {status});

// Чтение тела HTTP-запроса
async function body(req) {
  let b = '';

  for await (const chunk of req) {
    b += chunk;
    if (b.length > 100000) {
      throw fail(413, 'Слишком большой запрос');
    }
  }

  try {
    return JSON.parse(b || '{}');
  } catch {
    throw fail(400, 'Некорректный JSON');
  }
}

// Проверка данных заказа
function validateOrder(b) {
  if (
    !b ||
    typeof b !== 'object' ||
    !Array.isArray(b.items) ||
    !b.items.length
  ) {
    throw fail(400, 'Корзина пуста');
  }

  if (
    typeof b.phone !== 'string' ||
    !/^\+?[\d\s()-]{7,20}$/.test(b.phone) ||
    b.phone.replace(/\D/g, '').length < 7
  ) {
    throw fail(400, 'Укажите телефон');
  }

  if (
    b.email &&
    (typeof b.email !== 'string' || !/^\S+@\S+\.\S+$/.test(b.email))
  ) {
    throw fail(400, 'Некорректная почта');
  }

  if (
    !['pickup', 'delivery'].includes(b.delivery) ||
    !['card', 'cash'].includes(b.payment) ||
    typeof b.packaging !== 'boolean'
  ) {
    throw fail(400, 'Проверьте способ доставки и оплаты');
  }

  if (
    b.delivery === 'delivery' &&
    (typeof b.address !== 'string' || !b.address.trim())
  ) {
    throw fail(400, 'Укажите адрес');
  }

  const seen = new Set();

  const items = b.items.map((i) => {
    const g = goods.find((product) => product.id === i?.id);

    if (
      !g ||
      !Number.isInteger(i.quantity) ||
      i.quantity < 1 ||
      i.quantity > 999 ||
      seen.has(i.id)
    ) {
      throw fail(400, 'Некорректный товар или количество');
    }

    seen.add(i.id);

    return {
      id: g.id,
      name: g.name,
      price: g.price,
      quantity: i.quantity,
    };
  });

  return {
    items,
    phone: b.phone,
    email: b.email || '',
    delivery: b.delivery,
    address: b.delivery === 'delivery' ? b.address.trim() : '',
    payment: b.payment,
    packaging: b.packaging,
    total: items.reduce((s, i) => s + i.price * i.quantity, 0),
    count: items.reduce((s, i) => s + i.quantity, 0),
  };
}

// Создание HTTP-сервера
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;

  // Настройка CORS
  if (origin === 'http://localhost:3000') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  // Отправка JSON-ответа
  const send = (s, v) => {
    res.statusCode = s;
    res.end(JSON.stringify(v));
  };

  // Обработка предварительных CORS-запросов
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const path = new URL(req.url, 'http://localhost').pathname;
  const token = req.headers.cookie?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1];
  const logged = sessions.has(token);

  try {
    // Проверка источника POST-запроса
    if (req.method === 'POST' && origin && origin !== 'http://localhost:3000') {
      throw fail(403, 'Недопустимый источник запроса');
    }

    // Получение списка товаров
    if (req.method === 'GET' && path === '/goods') {
      return send(200, goods);
    }

    // Проверка текущей сессии
    if (req.method === 'GET' && path === '/session') {
      return send(200, {logged});
    }

    // Авторизация пользователя
    if (req.method === 'POST' && path === '/login') {
      const b = await body(req);

      if (
        b?.username !== (process.env.SHOP_USER || 'student') ||
        b?.password !== (process.env.SHOP_PASSWORD || '123')
      ) {
        throw fail(
          401,
          'Такого пользователя нет, возможно неправильный логин или пароль — проверьте данные',
        );
      }

      sessions.delete(token);

      const id = randomUUID();
      sessions.add(id);

      res.setHeader('Set-Cookie', `sid=${id}; HttpOnly; SameSite=Lax; Path=/`);
      return send(200, {logged: true});
    }

    // Выход из системы
    if (req.method === 'POST' && path === '/logout') {
      sessions.delete(token);
      res.setHeader(
        'Set-Cookie',
        'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
      );
      return send(200, {logged: false});
    }

    // Работа с заказами
    if (path === '/orders') {
      if (!logged) {
        throw fail(401, 'Войдите в систему');
      }

      // Получение списка заказов
      if (req.method === 'GET') {
        return send(200, await readOrders());
      }

      // Создание нового заказа
      if (req.method === 'POST') {
        const order = validateOrder(await body(req));

        const task = queue.then(async () => {
          const orders = await readOrders();

          const record = {
            ...order,
            id: Math.max(0, ...orders.map((o) => o.id)) + 1,
            date: new Date().toISOString(),
          };

          orders.unshift(record);

          const tmp =
            typeof ordersPath === 'string'
              ? `${ordersPath}.tmp`
              : new URL('orders.json.tmp', data);

          await writeFile(tmp, JSON.stringify(orders, null, 2));
          await rename(tmp, ordersPath);

          return record;
        });

        queue = task.catch(() => {});
        return send(201, await task);
      }
    }

    // Неизвестный маршрут
    send(404, {error: 'Не найдено'});
  } catch (e) {
    send(e.status || 500, {error: e.status ? e.message : 'Ошибка сервера'});
    if (!e.status) {
      console.error(e);
    }
  }
});

// Запуск сервера
server.listen(Number(process.env.PORT || 8080), 'localhost', () => {
  process.stdout.write(`Backend: http://localhost:${server.address().port}\n`);
});
