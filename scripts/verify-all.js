'use strict';

var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var invoice = require('../lib/invoice');
var inventory = require('../lib/inventory');
var ledger = require('../lib/ledger');
var orders = require('../lib/orders');

var db = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/db.json'), 'utf8'));

function money(amount) {
  return amount.toFixed(2);
}

console.log('Invoice reconciliation (INR)');
console.log('Order | Stored GST | Invoice GST | GST delta | Stored total | Invoice total | Total delta');
var mismatches = 0;
db.orders.forEach(function (order) {
  var figures = invoice.computeInvoiceFigures(order);
  var gstDelta = money(figures.tax - order.tax);
  var totalDelta = money(figures.total - order.total);
  if (Number(gstDelta) !== 0 || Number(totalDelta) !== 0) mismatches++;
  console.log([
    order.id, money(order.tax), money(figures.tax), gstDelta,
    money(order.total), money(figures.total), totalDelta
  ].join(' | '));
});

function showOrders(label, filters) {
  var result = orders.list(db, filters);
  console.log(label + ': ' + result.map(function (order) {
    return order.id + ' (' + order.date + ')';
  }).join(', '));
}

console.log();
showOrders('Newest first');
showOrders('From 2022-02-01', { from: '2022-02-01' });
showOrders('To 2022-01-31', { to: '2022-01-31' });

var ledgerDb = structuredClone(db);
var meera = ledgerDb.customers.find(function (customer) {
  return customer.name === 'Meera Joshi';
});
assert.ok(meera, 'Expected a Meera Joshi record');
var beforeBalance = meera.balance;
var settlement = ledger.recordSettlement(ledgerDb, meera.id, '500');
assert.equal(settlement.ok, true, settlement.error);
assert.equal(meera.balance, Number(money(beforeBalance - 500)));
console.log('\nMeera after settling "500" (INR): ' + money(beforeBalance) + ' -> ' + money(meera.balance));

var stockDb = structuredClone(db);
var product = stockDb.products.find(function (item) {
  return item.sku === 'SPC-001';
});
assert.ok(product, 'Expected stocked product SPC-001');
var line = { id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 };
var beforeStock = product.stock;
var beforeReserved = product.reserved;

function showStock(label) {
  console.log(label + ': stock=' + product.stock + ', reserved=' + product.reserved);
}

console.log('\nLast unit sale and cancellation (' + product.sku + ')');
showStock('Before');
assert.equal(inventory.getSellableStock(product), 1);
var available = inventory.check(stockDb.products, [line]);
assert.equal(available.ok, true, available.msg);
inventory.reserve(stockDb.products, [line]);
var order = orders.add(stockDb, { status: 'pending', items: [line] });
showStock('After selling');
assert.equal(product.stock, beforeStock - 1);
assert.equal(product.reserved, beforeReserved);
assert.equal(orders.cancel(stockDb, order.id).ok, true);
showStock('After cancelling');
assert.equal(orders.cancel(stockDb, order.id).ok, false);
assert.equal(product.stock, beforeStock);
assert.equal(product.reserved, beforeReserved);

assert.equal(mismatches, 0, 'Stored and invoice amounts must agree');
