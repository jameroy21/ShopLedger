'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 100, stock, reserved };
}

function line(item, qty) {
  return { id: item.id, sku: item.sku, name: item.name, hsn: item.hsn, price: item.price, qty };
}

function stockState(item) {
  return { stock: item.stock, reserved: item.reserved };
}

test('FIXED BEHAVIOUR: allows buying the last sellable unit', () => {
  const item = product(1, 0);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.deepEqual(inventory.check([item], [line(item, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: rejects two units when only one is sellable', () => {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [line(item, 2)]), {
    ok: false, msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory check accepts quantity zero with one sellable unit', () => {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [line(item, 0)]), { ok: true });
});

test('FIXED BEHAVIOUR: stock four with three reserved allows buying one', () => {
  const item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.equal(inventory.check([item], [line(item, 1)]).ok, true);
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
});

test('FIXED BEHAVIOUR: cancelling a pending order restores physical stock', () => {
  const item = product(4, 3);
  const products = [item];
  const order = { id: 1009, status: 'pending', paymentMode: 'cash', items: [line(item, 1)] };
  const db = { products, orders: [order] };

  assert.deepEqual(stockState(item), { stock: 4, reserved: 3 });
  inventory.reserve(products, order.items);
  assert.deepEqual(stockState(item), { stock: 3, reserved: 3 });
  assert.equal(orders.cancel(db, order.id, 'Customer cancelled').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(stockState(item), { stock: 4, reserved: 3 });
});

test('checkout allows the full sellable quantity and rejects any excess', () => {
  const item = product(4, 3);
  assert.deepEqual(inventory.check([item], [line(item, 1)]), { ok: true });
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
  assert.equal(inventory.check([item], [line(item, 1), line(item, 1)]).ok, false);
  assert.deepEqual(inventory.check([product(5, 3)], [line(item, 1), line(item, 1)]), { ok: true });
});

test('cancellation restores each product exactly once and preserves reserved quantities', () => {
  const first = product(4, 3);
  const second = { ...product(8, 2), id: 2 };
  const products = [first, second];
  const order = {
    id: 1009, status: 'pending', paymentMode: 'cash',
    items: [line(first, 1), line(second, 3)]
  };
  const db = { products, orders: [order] };
  const before = products.map(stockState);

  inventory.reserve(products, order.items);
  assert.deepEqual(products.map(stockState), [{ stock: 3, reserved: 3 }, { stock: 5, reserved: 2 }]);
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.deepEqual(products.map(stockState), before);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual(products.map(stockState), before);
});
