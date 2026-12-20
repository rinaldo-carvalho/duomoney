import test from 'node:test';
import assert from 'node:assert/strict';
import { currentMonth, monthOffset, parseMoney, seed, totals, suggestCategory } from './domain.js';
import { parseLines } from './pdf-lines.js';

test('Brazilian currency values are converted to integer cents', () => {
  assert.equal(parseMoney('1.234,56'), 123456);
  assert.equal(parseMoney('-42,05'), -4205);
  assert.throws(() => parseMoney('12,999'));
});
test('month navigation crosses year boundaries', () => {
  assert.equal(monthOffset('2026-01', -1), '2025-12');
  assert.equal(monthOffset('2026-12', 1), '2027-01');
});
test('monthly balance is based on confirmed invoices and selected-month refunds', () => {
  const m = currentMonth(), data = seed(m), t = totals(data, m);
  assert.equal(t.income, 1250000);
  assert.equal(t.fixed, 388500);
  assert.equal(t.variable, data.invoices.find(i => i.month === m).items.reduce((s,x)=>s+x.amount,0));
  assert.equal(t.pending, 19190);
  assert.equal(t.balance, t.income-t.fixed-t.variable);
});
test('category suggestions require a consistent exact-description history on same card', () => {
  const invoices=[{confirmed:true,card:'A',items:[{description:'Mercado Central',category:'Compartilhados'}]},
    {confirmed:true,card:'B',items:[{description:'Mercado Central',category:'Eri'}]}];
  assert.equal(suggestCategory(' mercado  central ','A',invoices),'Compartilhados');
  assert.equal(suggestCategory('Mercado Central','B',invoices),'Eri');
  assert.equal(suggestCategory('Mercado','A',invoices),'');
});
test('PDF text rows extract Brazilian amounts, credits and optional year', () => {
  const rows=parseLines(['05/12/2026 Mercado Central 1.234,56','07/12 Devolução - R$ 12,30','Resumo do mês 500,00']);
  assert.equal(rows.length,2);
  assert.equal(rows[0].amount,123456);
  assert.equal(rows[0].date,'2026-12-05');
  assert.equal(rows[1].amount,-1230);
});
