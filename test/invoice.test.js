'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const config = require('../config');

function makeOrder(id, items, coupon) {
  return {
    id,
    coupon,
    items: items.map((item) => ({
      ...item,
      gstRate: config.tax.hsnSlabs[item.hsn]
    }))
  };
}

function figures(order) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(order.items, order.coupon);
  return { invoiceFigures, checkoutFigures };
}

test('FIXED BEHAVIOUR: order #1001 invoice uses HSN rates from line data', () => {
  const order = makeOrder(1001, [
    { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2 },
    { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', price: 165, qty: 2 }
  ], '');
  const { invoiceFigures, checkoutFigures } = figures(order);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total,
    rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
  }, {
    subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
    rows: [{ gstPercent: 18, lineTax: 50.4 }, { gstPercent: 5, lineTax: 16.5 }]
  });
  assert.deepEqual([checkoutFigures.subtotal, checkoutFigures.discount, checkoutFigures.tax, checkoutFigures.total],
    [610, 0, 66.9, 676.9]);
});

test('FIXED BEHAVIOUR: order #1002 applies SAVE10 to subtotal before GST', () => {
  const order = makeOrder(1002, [
    { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1 },
    { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', price: 190, qty: 2 }
  ], 'SAVE10');
  const { invoiceFigures, checkoutFigures } = figures(order);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    total: invoiceFigures.total,
    rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
  }, {
    subtotal: 1020, discount: 102, tax: 45.9, total: 963.9,
    rows: [{ gstPercent: 5, lineTax: 28.8 }, { gstPercent: 5, lineTax: 17.1 }]
  });
  assert.deepEqual([checkoutFigures.subtotal, checkoutFigures.discount, checkoutFigures.tax, checkoutFigures.total],
    [1020, 102, 45.9, 963.9]);
});

test('FIXED BEHAVIOUR: order #1004 enforces the SAVE10 discount cap', () => {
  const order = makeOrder(1004, [
    { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
  ], 'SAVE10');
  const { invoiceFigures, checkoutFigures } = figures(order);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    total: invoiceFigures.total,
    rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
  }, {
    subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5,
    rows: [{ gstPercent: 5, lineTax: 104.5 }]
  });
  assert.deepEqual([checkoutFigures.subtotal, checkoutFigures.discount, checkoutFigures.tax, checkoutFigures.total],
    [2240, 150, 104.5, 2194.5]);
});

test('FIXED BEHAVIOUR: order #1008 matches checkout for all-18% items', () => {
  const order = makeOrder(1008, [
    { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 1 },
    { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', price: 180, qty: 2 }
  ], '');
  const { invoiceFigures, checkoutFigures } = figures(order);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total,
    rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
  }, {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
    rows: [{ gstPercent: 18, lineTax: 25.2 }, { gstPercent: 18, lineTax: 64.8 }]
  });
  assert.deepEqual([checkoutFigures.subtotal, checkoutFigures.discount, checkoutFigures.tax, checkoutFigures.total],
    [500, 0, 90, 590]);
});

test('invoice totals and GST match checkout for representative orders', () => {
  const cases = [
    makeOrder(1001, [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2 },
      { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', price: 165, qty: 2 }
    ], ''),
    makeOrder(1002, [
      { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1 },
      { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', price: 190, qty: 2 }
    ], 'SAVE10'),
    makeOrder(1004, [
      { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
    ], 'SAVE10'),
    makeOrder(1008, [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 1 },
      { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', price: 180, qty: 2 }
    ], '')
  ];

  for (const order of cases) {
    const { invoiceFigures, checkoutFigures } = figures(order);
    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      rows: checkoutFigures.lines.map(({ gstPercent, tax }) => ({ gstPercent, lineTax: tax }))
    }, `order #${order.id}`);
  }
});
