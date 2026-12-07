'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function makeOrders() {
  return [
    { id: 1008, date: '15/03/2022' },
    { id: 1004, date: '30/01/2022' },
    { id: 1001, date: '28/12/2021' }
  ];
}

function makeMeera() {
  return {
    nextSettlementId: 505,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };
}

test('FIXED BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates chronologically', () => {
  assert.deepEqual(orders.list({ orders: makeOrders() }, {}).map((order) => order.id), [1008, 1004, 1001]);
});

test('FIXED BEHAVIOUR: orders.list from YYYY-MM-DD filter includes later DD/MM/YYYY dates', () => {
  const result = orders.list({ orders: makeOrders() }, { from: '2022-01-30' });
  assert.deepEqual(result.map((order) => order.id), [1008, 1004]);
});

test('FIXED BEHAVIOUR: orders.list to YYYY-MM-DD filter includes all earlier dates', () => {
  const result = orders.list({ orders: makeOrders() }, { to: '2022-03-15' });
  assert.deepEqual(result.map((order) => order.id), [1008, 1004, 1001]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey changes ISO input to DD/MM/YYYY text', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 28/12/2021 '), '28/12/2021');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount 500 updates Meera to ₹732.01', () => {
  const db = makeMeera();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'Payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: string settlement amount is converted before updating customer totals', () => {
  const db = makeMeera();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement amount is rejected', () => {
  const result = ledger.recordSettlement(makeMeera(), 1, 0, 'cash', '');
  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
});

test('CURRENT BEHAVIOUR: negative settlement amount is rejected', () => {
  const result = ledger.recordSettlement(makeMeera(), 1, -25, 'cash', '');
  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
});

test('FIXED BEHAVIOUR: non-numeric settlement amount is rejected without changing the ledger', () => {
  const db = makeMeera();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash', 'Bad input');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('orders sort newest first and YYYY-MM-DD filters include the correct DD/MM/YYYY dates', () => {
  const db = { orders: makeOrders() };

  assert.deepEqual(orders.list(db, {}).map((order) => order.id), [1008, 1004, 1001]);
  assert.deepEqual(orders.list(db, { from: '2022-01-30' }).map((order) => order.id), [1008, 1004]);
  assert.deepEqual(orders.list(db, { to: '2022-03-15' }).map((order) => order.id), [1008, 1004, 1001]);
});

test('settlement string amount is converted to a number and invalid amounts are rejected', () => {
  const db = makeMeera();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(typeof result.settlement.amount, 'number');

  for (const amount of [0, -25, 'not-a-number', true]) {
    const invalidResult = ledger.recordSettlement(makeMeera(), 1, amount, 'cash', 'Invalid input');
    assert.equal(invalidResult.ok, false);
    assert.match(invalidResult.error, /greater than zero/);
  }
});
