export class Order {
  #orderId;
  #items;
  #status;

  constructor(orderId, items, status) {
    this.#orderId = orderId;
    this.#items = [...items];
    this.#status = status;
  }

  addItem(item) {
    this.#items.push(item);
  }

  removeItem(name) {
    const index = this.#items.findIndex((item) => item.name === name);

    if (index !== -1) {
      this.#items.splice(index, 1);
    }
  }

  getTotal() {
    let total = 0;

    for (const item of this.#items) {
      total += item.price;
    }

    return total;
  }

  get orderId() {
    return this.#orderId;
  }

  get items() {
    return [...this.#items];
  }

  get status() {
    return this.#status;
  }

  set status(status) {
    this.#status = status;
  }

  toJSON() {
    return {
      orderId: this.#orderId,
      items: this.#items,
      status: this.#status,
    };
  }
}

export function findOrdersByItem(orders, itemName) {
  const foundOrders = [];

  for (const order of orders) {
    for (const item of order.items) {
      if (item.name === itemName) {
        foundOrders.push(order.toJSON());
        break;
      }
    }
  }

  return foundOrders;
}

export function findOrdersByStatus(orders, statusName) {
  const foundOrders = [];

  for (const order of orders) {
    if (order.status === statusName) {
      foundOrders.push(order.toJSON());
    }
  }

  return foundOrders;
}

export function getUniqueItems(orders) {
  const uniqueItems = new Set();

  for (const order of orders) {
    for (const item of order.items) {
      uniqueItems.add(item.name);
    }
  }

  return [...uniqueItems];
}

export function groupOrdersByStatus(orders) {
  const groups = {};

  for (const order of orders) {
    if (!groups[order.status]) {
      groups[order.status] = [];
    }
    groups[order.status].push(order);
  }

  return groups;
}

export function getOrderPriceRange(order) {
  const total = order.getTotal();
  let range;

  if (total <= 1000) {
    range = '0-1000';
  } else if (total <= 5000) {
    range = '1000-5000';
  } else {
    range = '5000+';
  }

  return range;
}

export function groupOrdersByTotal(orders) {
  const groups = {};

  for (const order of orders) {
    const priceRange = getOrderPriceRange(order);

    if (!groups[priceRange]) {
      groups[priceRange] = [];
    }

    groups[priceRange].push({
      orderId: order.orderId,
      items: order.items,
      status: order.status,
      total: order.getTotal(),
    });
  }

  return groups;
}
