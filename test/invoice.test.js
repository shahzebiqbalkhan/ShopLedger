'use strict';

const { test } = require('node:test');
const assert = require('node:assert').strict;
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Synthetic fixtures only: no store import or database access.
// gstRate is deliberately undefined so HSN supplies the slab.
// These are not copies of database records.
function item(id, name, hsn, price, qty) {
  return { id, name, sku: 'TEST-' + id, hsn, price, qty, gstRate: undefined };
}

function amounts(result) {
  const { subtotal, discount, tax, cgst, sgst, total } = result;
  return { subtotal, discount, tax, cgst, sgst, total };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001-style mixed slabs use HSN rates',
    order: { id: 1001, coupon: '', items: [
      item(1, 'Rice', '1006', 640, 1),
      item(6, 'Ghee', '0405', 450, 1)
    ] },
    invoice: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176 },
    checkout: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176 },
    invoiceLines: [[640, 5, 32], [450, 12, 54]],
    checkoutSlabs: [5, 12],
    checkoutTaxes: [32, 54]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002-style SAVE10 discounts before GST',
    order: { id: 1002, coupon: 'SAVE10', items: [
      item(1, 'Rice', '1006', 640, 1),
      item(4, 'Oil', '1512', 190, 2)
    ] },
    invoice: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
    checkout: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
    invoiceLines: [[640, 5, 28.8], [380, 5, 17.1]],
    checkoutSlabs: [5, 5],
    checkoutTaxes: [28.8, 17.1]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004-style SAVE10 respects the 150 cap',
    order: { id: 1004, coupon: 'SAVE10', items: [
      item(5, 'Groundnut oil', '1508', 1120, 2)
    ] },
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    invoiceLines: [[2240, 5, 104.5]],
    checkoutSlabs: [5],
    checkoutTaxes: [104.5]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008-style all-18-percent cart agrees',
    order: { id: 1008, coupon: '', items: [
      item(8, 'Tea', '0902', 140, 1),
      item(12, 'Concentrate', '2106', 180, 2)
    ] },
    invoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    checkout: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    invoiceLines: [[140, 18, 25.2], [360, 18, 64.8]],
    checkoutSlabs: [18, 18],
    checkoutTaxes: [25.2, 64.8]
  }
];

test('Invoice matches checkout totals and per-line GST for every fixture', () => {
  for (const { order } of cases) {
    const billed = pricing.computeTotals(order.items, order.coupon);
    const printed = invoice.computeInvoiceFigures(order);
    assert.deepStrictEqual(amounts(printed), amounts(billed), 'order ' + order.id);
    assert.deepStrictEqual(
      printed.rows.map(row => [row.gstPercent, row.lineTax]),
      billed.lines.map(line => [line.gstPercent, line.tax]),
      'line GST for order ' + order.id
    );
  }
});

for (const fixture of cases) {
  test(fixture.name, () => {
    const { order } = fixture;
    const actualInvoice = invoice.computeInvoiceFigures(order);
    const actualCheckout = pricing.computeTotals(order.items, order.coupon);

    // Literal expectations pin the invoice and checkout amounts independently.
    assert.deepStrictEqual(amounts(actualInvoice), fixture.invoice);
    assert.deepStrictEqual(amounts(actualCheckout), fixture.checkout);
    assert.deepStrictEqual(actualCheckout.lines.map(line => line.gstPercent), fixture.checkoutSlabs);
    assert.deepStrictEqual(actualCheckout.lines.map(line => line.tax), fixture.checkoutTaxes);
    assert.deepStrictEqual(actualInvoice.rows, order.items.map((line, index) => ({
      name: line.name, sku: line.sku, hsn: line.hsn, qty: line.qty, price: line.price,
      line: fixture.invoiceLines[index][0],
      gstPercent: fixture.invoiceLines[index][1],
      lineTax: fixture.invoiceLines[index][2]
    })));
  });
}
