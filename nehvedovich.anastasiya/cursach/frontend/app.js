const $ = (s) => document.querySelector(s);
const app = $('#app');
const modal = $('#modal');

const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );

const money = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;
const icon = (n) => `<img class="icon" src="/assets/icons/${n}.svg" alt="">`;

const api = async (path, data) => {
  const r = await fetch(`http://localhost:8080${path}`, {
    credentials: 'include',
    ...(data !== undefined
      ? {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(data),
        }
      : {}),
  });

  const b = await r.json();
  if (!r.ok) {
    if (r.status === 401 && path !== '/login') {
      logged = false;
      go('/login');
    }
    throw Error(b.error);
  }
  return b;
};

let logged = false;
let goods = [];
let cart = {};
let selected = new Set();
let sort = 'new-desc';
let page = 1;
let filters = {};
let tab = 'cart';
let orders = [];
let success = '';
const slide = {hit: 0, new: 0};
let busy = false;
let activeProduct = null;

let checkout = {
  delivery: 'pickup',
  payment: '',
  phone: '',
  email: '',
  address: '',
  packaging: false,
};

try {
  const b = JSON.parse(localStorage.getItem('gadget-cart') || '{}');
  if (b && typeof b === 'object' && !Array.isArray(b)) {
    cart = Object.fromEntries(
      Object.entries(b).filter(
        ([id, n]) =>
          /^\d+$/.test(id) && Number.isInteger(n) && n > 0 && n <= 999,
      ),
    );
  }
} catch {
  // При повреждённых данных сохранённой корзины оставляем её пустой.
}

const qty = (id) => cart[id] || 0;
const count = () => Object.values(cart).reduce((s, n) => s + n, 0);
const find = (id) => goods.find((g) => g.id === Number(id));

function save() {
  if (count()) {
    localStorage.setItem('gadget-cart', JSON.stringify(cart));
  } else {
    localStorage.removeItem('gadget-cart');
  }
}

function go(path) {
  history.pushState({}, '', path);
  render();
  window.scrollTo(0, 0);
}

function header() {
  const p = location.pathname;
  $('#header').innerHTML = `
        <div class="wrap head">
            <a class="logo" href="/" data-nav>
                <img src="/assets/logo.png" alt="Gadget Hub">
            </a>
            <nav>
                <a data-nav href="/catalog" class="${p === '/catalog' ? 'active' : ''}">
                    ${icon('catalog')} Каталог
                </a>
                ${
                  logged
                    ? `
                    <a data-nav href="/cart" class="${p === '/cart' ? 'active' : ''}">
                        ${icon('card')} Корзина
                        ${count() ? `<span class="badge pink">${count()}</span>` : ''}
                    </a>
                    <button class="link" data-action="logout">${icon('profile')} Выйти</button>
                `
                    : `
                    <a href="/login" data-nav>${icon('profile')} Войти</a>
                `
                }
            </nav>
        </div>`;
}

$('#footer').innerHTML = `
    <div class="wrap foot">
        <div>
            <b>Gadget Hub</b>
            <p>Магазин надежных гаджетов</p>
            <small>© 2024 ООО «Гаджет Хаб». Все права защищены</small>
        </div>
        <a class="footer-phone" href="tel:88006783424"> ${icon('mobile')} 8 (800) 678-34-24 </a>
        <div class="social">
            ${[
              ['vk', 'https://vk.com/'],
              ['telegram', 'https://t.me/'],
              ['whatsapp', 'https://www.whatsapp.com/'],
            ]
              .map(
                ([n, u]) => `
                <a href="${u}" target="_blank" rel="noopener">
                    <img alt="${n}" src="/assets/social%20icons/${n}.png">
                </a>
            `,
              )
              .join('')}
        </div>
    </div>`;

function labels(g) {
  return `<span class="labels">
        ${g.new ? '<span class="badge green">Новинка</span>' : ''}
        ${g.hit ? '<span class="badge pink">Хит</span>' : ''}
    </span>`;
}

function controls(g) {
  return qty(g.id)
    ? `
        <div class="quantity">
            <span class="in-cart">${icon('card')} ${qty(g.id)} шт.</span>
            <button data-action="minus" data-id="${g.id}" aria-label="Уменьшить">−</button>
            <span class="quantity-value">${qty(g.id)}</span>
            <button data-action="plus" data-id="${g.id}" aria-label="Увеличить">+</button>
        </div>`
    : `<button class="primary" data-action="plus" data-id="${g.id}">${icon('card')} В корзину</button>`;
}

function card(g, show = true) {
  return `
        <article class="product" ${show ? 'tabindex="0" role="button"' : ''} data-product="${g.id}">
            <div class="photo">
                <img src="${esc(g.image)}" alt="${esc(g.name)}">
                ${labels(g)}
            </div>
            <strong class="price">${money(g.price)}</strong>
            <div class="name" title="${esc(g.name)}">${esc(g.name)}</div>
            <div class="rating"><span>★</span> ${String(g.rating).replace('.', ',')}</div>
            ${show ? controls(g) : ''}
        </article>`;
}

function home() {
  const carousel = (key) => {
    const list = goods.filter((g) => g[key]);
    return `
            <section class="carousel">
                <img class="symbol ${key}" src="/assets/icons/${key}.svg" alt="">
                <button class="arrow" data-action="slide" data-key="${key}" data-step="-1">‹</button>
                <div class="three">
                    ${Array.from({length: Math.min(3, list.length)}, (_, i) =>
                      card(list[(slide[key] + i) % list.length], false),
                    ).join('')}
                </div>
                <button class="arrow" data-action="slide" data-key="${key}" data-step="1">›</button>
            </section>`;
  };

  app.innerHTML = `
    <img class="hero" src="/assets/hero.png" alt="SUPER SALE — умный робот-друг">
    <div class="home-sections">
      ${carousel('hit')}
      ${carousel('new')}

      <h2>Преимущества</h2>

      <div class="three perks">
        <div>
          <img src="/assets/icons/rocket.svg" alt="">
          Утром заказали,<br>вечером получили
        </div>
        <div>
          <img src="/assets/icons/refund.svg" alt="">
          С товаром что-то не так?<br>Вернем деньги
        </div>
        <div>
          <img src="/assets/icons/certificate.svg" alt="">
          Только оригинальные<br>товары
        </div>
      </div>

      <h2>Работаем 24/7</h2>

      <div class="three contacts">
        <a href="tel:88006783424">
          <img src="/assets/icons/phone.svg" alt="">
          <span>8 (800) 678-34-24</span>
        </a>

        <a href="mailto:gadget@hub.ru">
          <img src="/assets/icons/mail.svg" alt="">
          <span>gadget@hub.ru</span>
        </a>

        <div>
          <img src="/assets/icons/location.svg" alt="">
          <span>
            Санкт-Петербург, ул.<br>
            Барочная, д.7, корпус 2
          </span>
        </div>
      </div>
    </div>`;
}

function login() {
  app.innerHTML = `
        <section class="login">
            <h1>Добро пожаловать!</h1>
            <form id="login" class="login-form" novalidate>
                <label>Логин
                    <input name="username" autocomplete="username" required>
                    <small></small>
                </label>
                <label>Пароль
                    <input type="password" name="password" autocomplete="current-password" required>
                    <small></small>
                </label>
                <button class="primary">Войти</button>
            </form>
        </section>`;
}

const choices = (key, title, values) => `
    <fieldset>
        <legend>${title}</legend>
        ${values
          .map(
            (v) => `
            <label class="check">
                <input type="checkbox" name="${key}" value="${esc(v)}"
                    ${(filters[key] || []).includes(v) ? 'checked' : ''}>
                ${esc(v)}
            </label>
        `,
          )
          .join('')}
    </fieldset>`;

function catalog() {
  const list = goods.filter(
    (g) =>
      (filters.min === null ||
        filters.min === undefined ||
        g.price >= filters.min) &&
      (filters.max === null ||
        filters.max === undefined ||
        g.price <= filters.max) &&
      (!filters.type?.length || filters.type.includes(g.type)) &&
      (!filters.color?.length || filters.color.includes(g.color)),
  );

  const [key, dir] = sort.split('-');
  list.sort((a, b) => {
    const d =
      key === 'price'
        ? a.price - b.price
        : key === 'rating'
          ? a.rating - b.rating
          : Number(a.new) - Number(b.new) || a.date.localeCompare(b.date);
    return dir === 'asc' ? d : -d;
  });

  const pages = Math.max(1, Math.ceil(list.length / 9));
  page = Math.min(page, pages);

  let nums;

  if (pages <= 3) {
    nums = Array.from({length: pages}, (_, i) => i + 1);
  } else if (page <= 3) {
    nums = [1, 2, 3, '…', pages];
  } else if (page >= pages - 1) {
    nums = [1, '…', pages - 2, pages - 1, pages];
  } else {
    nums = [1, '…', page, '…', pages];
  }

  app.innerHTML = `
        <h1>Каталог товаров</h1>

        <div class="sort">
            ${[
              ['new-desc', 'Новые'],
              ['price-desc', 'Подороже'],
              ['price-asc', 'Подешевле'],
              ['rating-desc', 'Популярные'],
            ]
              .map(
                ([v, n]) => `
                <button class="${sort === v ? 'active' : ''}" data-action="sort" data-value="${v}">${n}</button>
            `,
              )
              .join('')}
        </div>
        <div class="catalog">
            <section>
                <div class="three products">
                    ${
                      list
                        .slice((page - 1) * 9, page * 9)
                        .map((g) => card(g))
                        .join('') ||
                      '<p class="empty-result">Товары по вашему запросу не найдены</p>'
                    }
                </div>
                <div class="pagination">
                    ${nums
                      .map((n) =>
                        n === '…'
                          ? '<span>…</span>'
                          : `
                        <button class="${n === page ? 'current' : ''}" data-action="page" data-value="${n}">${n}</button>
                    `,
                      )
                      .join('')}
                    ${page < pages ? `<button data-action="page" data-value="${page + 1}">›</button>` : ''}
                </div>
            </section>
            <form id="filters" class="filters">
                <fieldset>
                    <legend>Цена, ₽</legend>
                    <div class="range">
                        <label>От
                            <input type="number" min="0" name="min" value="${filters.min ?? ''}" placeholder="0">
                        </label>
                        <label>До
                            <input type="number" min="0" name="max" value="${filters.max ?? ''}" placeholder="167890">
                        </label>
                    </div>
                </fieldset>
                ${choices('type', 'Тип товара', [...new Set(goods.map((g) => g.type))])}
                ${choices('color', 'Цвет', [...new Set(goods.map((g) => g.color))])}
                <div class="actions">
                    <button class="primary">Показать</button>
                    <button type="button" class="pink-link" data-action="reset">Сбросить</button>
                </div>
                <small id="filter-error"></small>
            </form>
        </div>`;
}

function cartPage() {
  const rows = Object.entries(cart)
    .map(([id, n]) => [find(id), n])
    .filter(([g]) => g);

  app.innerHTML = `
        <div class="tabs">
            <button data-action="tab" data-value="cart" class="${tab === 'cart' ? 'active' : ''}">Корзина</button>
            <button data-action="tab" data-value="orders" class="${tab === 'orders' ? 'active' : ''}">История заказов</button>
        </div>`;

  if (tab === 'orders') {
    app.innerHTML += orders.length
      ? orders
          .map(
            (o) => `
            <div class="order">
                <b>№ ${o.id} от ${new Date(o.date).toLocaleDateString('ru-RU')}</b>
                <span>${o.count} шт.</span>
                <strong>${money(o.total)}</strong>
            </div>
        `,
          )
          .join('')
      : '<div class="empty">Заказов пока нет</div>';
    return;
  }

  if (!rows.length) {
    app.innerHTML += `
        <div class="empty empty-cart">
            <img src="/assets/empty-cart.svg" alt="" class="empty-cart-image">

            <h1>${success ? esc(success) : 'Пока пусто'}</h1>

            <p>
                Ознакомьтесь с новинками и хитами на главной<br>
                или найдите нужное в каталоге
            </p>

            <div class="actions">
                <a class="primary" href="/catalog" data-nav>
                    Перейти в каталог
                </a>

                <a href="/" data-nav>
                    Главная страница
                </a>
            </div>
        </div>`;
    return;
  }

  const marked = rows.filter(([g]) => selected.has(g.id));

  app.innerHTML += `
        <div class="cart-toolbar">
            <label class="check">
                <input type="checkbox" id="all" ${marked.length === rows.length ? 'checked' : ''}>
                Выбрать все
            </label>
            ${marked.length ? '<button class="pink-link" data-action="delete-selected">Удалить выбранные</button>' : ''}
            <span>${marked.reduce((s, [, n]) => s + n, 0)} шт. на
                ${money(marked.reduce((s, [g, n]) => s + g.price * n, 0))}
            </span>
        </div>
        ${rows
          .map(
            ([g, n]) => `
            <div class="cart-row">
                <input aria-label="Выбрать товар" type="checkbox" data-select="${g.id}"
                    ${selected.has(g.id) ? 'checked' : ''}>
                <img src="${esc(g.image)}" alt="">
                <b>${esc(g.name)}</b>
                <div class="quantity">
                    <button data-action="minus" data-id="${g.id}">−</button>
                    ${n}
                    <button data-action="plus" data-id="${g.id}">+</button>
                </div>
                <strong>${money(g.price * n)}</strong>
                <button class="pink-link" data-action="delete" data-id="${g.id}">Удалить</button>
            </div>
        `,
          )
          .join('')}
        <p class="total">Всего: ${count()} шт. на ${money(rows.reduce((s, [g, n]) => s + g.price * n, 0))}</p>
        <h2>Оформление заказа</h2>
        <form id="checkout" class="checkout-form" novalidate>
            <div class="two">
                <label>Телефон
                    <input name="phone" type="tel" required value="${esc(checkout.phone)}">
                    <small></small>
                </label>
                <label>E-mail
                    <input name="email" type="email" value="${esc(checkout.email)}">
                    <small></small>
                </label>
            </div>
            <div class="actions">
                <label class="check">
                    <input type="radio" name="delivery" value="pickup"
                        ${checkout.delivery === 'pickup' ? 'checked' : ''}>Самовывоз
                </label>
                <label class="check">
                    <input type="radio" name="delivery" value="delivery"
                        ${checkout.delivery === 'delivery' ? 'checked' : ''}>Доставка
                </label>
            </div>
            <label id="address" class="delivery-address" ${checkout.delivery === 'pickup' ? 'hidden' : ''}>
                Адрес доставки
                <input name="address" value="${esc(checkout.address)}"
                    ${checkout.delivery === 'delivery' ? 'required' : ''}>
                <small></small>
            </label>
            <label>Способ оплаты
                <select name="payment" required>
                    <option value="">Не выбрано</option>
                    <option value="card" ${checkout.payment === 'card' ? 'selected' : ''}>По карте</option>
                    <option value="cash" ${checkout.payment === 'cash' ? 'selected' : ''}>Наличными</option>
                </select>
                <small></small>
            </label>
            <label class="check">
                <input type="checkbox" name="packaging" ${checkout.packaging ? 'checked' : ''}>Нужна упаковка
            </label>
            <button class="primary" ${busy ? 'disabled' : ''}>Оформить заказ</button>
        </form>`;
}

function render() {
  let p = location.pathname;
  if (!logged && ['/catalog', '/cart'].includes(p)) {
    history.replaceState({}, '', '/login');
    p = '/login';
  }

  header();
  app.className = `app wrap ${p === '/' ? 'home' : 'inner'}`;

  if (p === '/login') {
    login();
  } else if (p === '/catalog') {
    catalog();
  } else if (p === '/cart') {
    cartPage();
  } else {
    home();
  }
}

function showModal(html) {
  modal.innerHTML = `<button class="close" data-action="close" aria-label="Закрыть">×</button>${html}`;
  if (!modal.open) {
    modal.showModal();
  }
}

function productModal(id) {
  const g = find(id);
  if (!g) {
    return;
  }

  activeProduct = id;
  showModal(`
        <div class="detail">
            <div class="photo">
                <img src="${esc(g.image)}" alt="">${labels(g)}
            </div>
            <div>
                <h2>${esc(g.name)}</h2>
                <div class="rating">★ ${g.rating}</div>
                <p>${esc(g.description)}</p>
                <h3>Характеристики</h3>
                ${Object.entries(g.specs)
                  .map(
                    ([k, v]) => `
                    <div class="spec"><span>${esc(k)}</span><b>${esc(v)}</b></div>
                `,
                  )
                  .join('')}
                <h2>${money(g.price)}</h2>
                ${controls(g)}
            </div>
        </div>`);
}

function confirmDelete(ids) {
  activeProduct = null;
  showModal(`
        <h2>Вы уверены, что хотите удалить?</h2>
        <p>${ids.map((id) => esc(find(id)?.name)).join('<br>')}</p>
        <div class="actions">
            <button class="primary" data-action="confirm-delete" data-ids="${ids.join(',')}">Да, удалить</button>
            <button class="pink-link" data-action="close">Отмена</button>
        </div>`);
}

function capture() {
  const f = $('#checkout');
  if (f) {
    const d = new FormData(f);
    checkout = {
      phone: d.get('phone'),
      email: d.get('email'),
      address: d.get('address'),
      delivery: d.get('delivery'),
      payment: d.get('payment'),
      packaging: d.has('packaging'),
    };
  }
}

function changeQty(id, delta) {
  capture();

  if (delta < 0 && qty(id) === 1 && location.pathname === '/cart') {
    confirmDelete([id]);
    return;
  }

  const n = Math.max(0, Math.min(999, qty(id) + delta));
  if (n) {
    cart[id] = n;
  } else {
    delete cart[id];
    selected.delete(id);
  }

  success = '';
  save();

  if (location.pathname === '/catalog') {
    header();
    document.querySelectorAll(`[data-product="${id}"]`).forEach((el) => {
      const old = el.querySelector('.quantity, .primary');
      if (old) {
        old.outerHTML = controls(find(id));
      }
    });
  } else {
    render();
  }

  if (activeProduct !== null && modal.open) {
    productModal(activeProduct);
  }
}

modal.addEventListener('close', () => {
  activeProduct = null;
});

window.addEventListener('popstate', () => {
  render();
  if (location.pathname === '/cart' && tab === 'orders') {
    loadOrders();
  }
});

async function loadOrders() {
  try {
    orders = await api('/orders');
    if (location.pathname === '/cart' && tab === 'orders') {
      render();
    }
  } catch (e) {
    showModal(`<p>${esc(e.message)}</p>`);
  }
}

document.addEventListener('click', async (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    e.preventDefault();
    go(nav.getAttribute('href'));
    if (location.pathname === '/cart' && tab === 'orders') {
      loadOrders();
    }
    return;
  }

  const b = e.target.closest('[data-action]');
  if (!b) {
    const p = e.target.closest('[data-product]');
    if (p && location.pathname === '/catalog') {
      productModal(Number(p.dataset.product));
    }
    return;
  }

  const a = b.dataset.action;
  const id = Number(b.dataset.id);

  try {
    if (a === 'logout') {
      await api('/logout', {});
      logged = false;
      go('/');
    } else if (a === 'plus' || a === 'minus') {
      changeQty(id, a === 'plus' ? 1 : -1);
    } else if (a === 'slide') {
      const k = b.dataset.key;
      const n = goods.filter((g) => g[k]).length;
      if (n) {
        slide[k] = (slide[k] + Number(b.dataset.step) + n) % n;
        home();
      }
    } else if (a === 'sort') {
      sort = b.dataset.value;
      page = 1;
      catalog();
    } else if (a === 'page') {
      page = Number(b.dataset.value);
      catalog();
      window.scrollTo(0, 0);
    } else if (a === 'reset') {
      filters = {};
      page = 1;
      catalog();
    } else if (a === 'close') {
      modal.close();
    } else if (a === 'tab') {
      capture();
      tab = b.dataset.value;
      render();
      if (tab === 'orders') {
        loadOrders();
      }
    } else if (a === 'delete') {
      confirmDelete([id]);
    } else if (a === 'delete-selected') {
      confirmDelete([...selected]);
    } else if (a === 'confirm-delete') {
      capture();
      b.dataset.ids
        .split(',')
        .map(Number)
        .forEach((productId) => {
          delete cart[productId];
          selected.delete(productId);
        });
      save();
      modal.close();
      render();
    }
  } catch (err) {
    showModal(`<p>${esc(err.message)}</p>`);
  }
});

document.addEventListener('keydown', (e) => {
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target.matches('[data-product][tabindex]')
  ) {
    e.preventDefault();
    productModal(Number(e.target.dataset.product));
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'all') {
    capture();
    selected = new Set(e.target.checked ? Object.keys(cart).map(Number) : []);
    render();
  } else if (e.target.dataset.select) {
    capture();
    const id = Number(e.target.dataset.select);
    if (e.target.checked) {
      selected.add(id);
    } else {
      selected.delete(id);
    }
    render();
  } else if (e.target.name === 'delivery') {
    capture();
    const a = $('#address');
    if (a) {
      a.hidden = checkout.delivery === 'pickup';
      a.querySelector('input').required = !a.hidden;
    }
  }
});

function checkForm(f) {
  let valid = true;
  for (const el of f.querySelectorAll('input,select')) {
    if (el.type === 'checkbox' || el.type === 'radio') {
      continue;
    }

    const err =
      el.required && !el.value.trim()
        ? 'Заполните обязательное поле'
        : !el.validity.valid
          ? 'Проверьте формат'
          : el.name === 'phone' &&
              (!/^\+?[\d\s()-]{7,20}$/.test(el.value) ||
                el.value.replace(/\D/g, '').length < 7)
            ? 'Проверьте номер телефона'
            : '';

    el.classList.toggle('invalid', !!err);
    const sm = el.parentElement.querySelector('small');
    if (sm) {
      sm.textContent = err;
    }
    if (err) {
      valid = false;
    }
  }
  return valid;
}

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const d = new FormData(f);

  try {
    if (f.id === 'login') {
      if (!checkForm(f)) {
        return;
      }
      await api('/login', {
        username: d.get('username'),
        password: d.get('password'),
      });
      logged = true;
      go('/');
    } else if (f.id === 'filters') {
      const min = d.get('min');
      const max = d.get('max');
      if (
        !f.checkValidity() ||
        (min !== '' && max !== '' && Number(min) > Number(max))
      ) {
        $('#filter-error').textContent = 'Проверьте диапазон цен';
        return;
      }
      filters = {
        min: min === '' ? null : Number(min),
        max: max === '' ? null : Number(max),
        type: d.getAll('type'),
        color: d.getAll('color'),
      };
      page = 1;
      catalog();
    } else if (f.id === 'checkout') {
      if (busy || !checkForm(f)) {
        return;
      }
      capture();
      busy = true;
      f.querySelector('button').disabled = true;

      const o = await api('/orders', {
        ...checkout,
        items: Object.entries(cart).map(([id, quantity]) => ({
          id: Number(id),
          quantity,
        })),
      });

      cart = {};
      selected.clear();
      save();

      checkout = {
        delivery: 'pickup',
        payment: '',
        phone: '',
        email: '',
        address: '',
        packaging: false,
      };

      success = 'Спасибо, ваш заказ успешно оформлен';
      render();

      showModal(`
          <div class="order-success">
              <img src="/assets/icons/order-success.svg" alt="" >
              <h2>Спасибо за заказ!</h2>
              <p>Номер заказа ${o.id}.</p>
              <p> Мы свяжемся с вами в течение 10 минут, чтобы уточнить удобное для вас время доставки. </p>
              <button class="primary" data-action="close"> Ок </button>
          </div>
      `);
    }
  } catch (err) {
    showModal(`
            <h2>Ошибка</h2>
            <p>${esc(err.message)}</p>
            <button class="primary" data-action="close">Ок</button>`);
  } finally {
    busy = false;
    if (f.id === 'checkout' && f.isConnected) {
      f.querySelector('button').disabled = false;
    }
  }
});

try {
  [goods, {logged}] = await Promise.all([api('/goods'), api('/session')]);
  for (const id of Object.keys(cart)) {
    if (!find(id)) {
      delete cart[id];
    }
  }
  save();
  render();
} catch {
  app.innerHTML = `<p>Не удалось подключиться к серверу. Запустите backend на порту 8080 и обновите страницу.</p>`;
}

window.addEventListener('scroll', () => {
  $('#header').classList.toggle('scrolled', window.scrollY > 0);
});
