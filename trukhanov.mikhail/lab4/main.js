import './model.js';
import {Order} from './model.js';

const orderForm = document.querySelector('[data-testid="entity-form"]');
const orderList = document.querySelector('[data-testid="entity-list"]');

const orders = JSON.parse(localStorage.getItem('orders') ?? '[]').map(
  (data) => new Order(data.orderId, data.items, data.status),
);

renderOrders();

orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = new FormData(orderForm);

  const orderId = Number(data.get('orderId'));
  const orderStatus = data.get('status');

  if (orders.some((order) => order.orderId === orderId)) {
    alert('Заказ с таким ID уже существует');
    return;
  }

  const order = new Order(orderId, [], orderStatus);

  await new Promise((resolve) => {
    setTimeout(() => {
      orders.push(order);
      resolve();
    }, 500);
  });

  saveOrders();
  renderOrders();
  orderForm.reset();
});

function createOrderCard(order) {
  const orderCard = document.createElement('div');
  orderCard.className = 'order-card';
  orderCard.dataset.testid = 'entity-card';

  const title = document.createElement('h2');
  title.innerText = `Заказ №${order.orderId}`;
  orderCard.appendChild(title);

  const status = document.createElement('p');
  status.innerText = 'Статус: ';

  const statusSelect = orderForm.querySelector('select').cloneNode(true);
  statusSelect.id = `status-${order.orderId}`;
  statusSelect.value = order.status;

  status.appendChild(statusSelect);
  orderCard.appendChild(status);

  statusSelect.addEventListener('change', () => {
    order.status = statusSelect.value;
    saveOrders();
    renderOrders();
  });

  const totalPrice = document.createElement('p');
  totalPrice.innerText = `Общая стоимость: ${order.getTotal()}`;
  orderCard.appendChild(totalPrice);

  const deleteOrderButton = document.createElement('button');
  deleteOrderButton.type = 'button';
  deleteOrderButton.dataset.testid = 'delete-entity';
  deleteOrderButton.innerText = `Удалить заказ`;
  deleteOrderButton.className = 'delete-button';
  orderCard.appendChild(deleteOrderButton);

  deleteOrderButton.addEventListener('click', async () => {
    await new Promise((resolve) => {
      setTimeout(() => {
        const orderIndex = orders.indexOf(order);
        orders.splice(orderIndex, 1);
        resolve();
      }, 500);
    });

    saveOrders();
    renderOrders();
  });

  const items = document.createElement('ul');
  items.className = 'items';

  for (const item of order.items) {
    const li = document.createElement('li');
    li.textContent = `${item.name} — ${item.price}`;

    const deleteItemButton = document.createElement('button');
    deleteItemButton.className = 'delete-button';
    deleteItemButton.innerText = 'Удалить';

    deleteItemButton.addEventListener('click', async () => {
      await new Promise((resolve) => {
        setTimeout(() => {
          order.removeItem(item.name);
          resolve();
        }, 500);
      });

      saveOrders();
      renderOrders();
    });

    li.appendChild(deleteItemButton);

    items.appendChild(li);
  }

  orderCard.appendChild(items);

  const addItemForm = document.createElement('form');
  addItemForm.className = 'addItem';
  orderCard.appendChild(addItemForm);

  const itemNameRow = document.createElement('div');
  itemNameRow.className = 'itemNameRow';
  addItemForm.appendChild(itemNameRow);

  const itemName = document.createElement('label');
  itemName.innerText = 'Название товара';
  itemNameRow.appendChild(itemName);

  const itemNameInput = document.createElement('input');
  itemNameInput.type = 'text';
  itemNameInput.id = `itemName-${order.orderId}`;
  itemName.htmlFor = itemNameInput.id;
  itemNameInput.name = 'itemName';
  itemNameInput.required = true;
  itemNameInput.placeholder = 'Введите название товара';
  itemNameRow.appendChild(itemNameInput);

  const itemPriceRow = document.createElement('div');
  itemPriceRow.className = 'itemPriceRow';
  addItemForm.appendChild(itemPriceRow);

  const itemPrice = document.createElement('label');
  itemPrice.innerText = 'Стоимость товара';
  itemPriceRow.appendChild(itemPrice);

  const itemPriceInput = document.createElement('input');
  itemPriceInput.type = 'number';
  itemPriceInput.required = true;
  itemPriceInput.min = '0';
  itemPriceInput.id = `itemPrice-${order.orderId}`;
  itemPrice.htmlFor = itemPriceInput.id;
  itemPriceInput.name = 'itemPrice';
  itemPriceInput.placeholder = 'Введите стоимость товара';
  itemPriceRow.appendChild(itemPriceInput);

  const addItemButton = document.createElement('button');
  addItemButton.type = 'submit';
  addItemButton.innerText = 'Добавить товар';

  addItemForm.appendChild(addItemButton);

  addItemForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = new FormData(addItemForm);

    const name = data.get('itemName');
    const price = Number(data.get('itemPrice'));

    await new Promise((resolve) => {
      setTimeout(() => {
        order.addItem({name, price});
        resolve();
      }, 500);
    });

    saveOrders();
    renderOrders();
  });

  return orderCard;
}

function renderOrders() {
  orderList.replaceChildren();

  for (const order of orders) {
    orderList.appendChild(createOrderCard(order));
  }
}

function saveOrders() {
  localStorage.setItem('orders', JSON.stringify(orders));
}
