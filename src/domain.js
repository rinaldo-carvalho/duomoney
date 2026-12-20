export const categories = ['Compartilhados', 'Eri', 'Rinaldo', 'Outros'];
export const uid = () => globalThis.crypto.randomUUID();
export function monthOffset(month, offset) {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(year, m - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export const money = cents => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export function parseMoney(value) {
  let raw = String(value).trim().replace(/R\$|\s/g, '');
  if (/^-?\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(raw)) raw=raw.replace(/\./g,'');
  if (!/^-?\d+(?:[.,]\d{1,2})?$/.test(raw)) throw new Error('Informe um valor válido, como 125,50.');
  const negative = raw.startsWith('-');
  const [whole, fraction = ''] = raw.replace('-', '').split(/[.,]/);
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > 99999999999) throw new Error('Valor fora do limite.');
  return negative ? -cents : cents;
}
export function totals(data, month) {
  const invoices = data.invoices.filter(i => i.month === month && i.confirmed);
  const items = invoices.flatMap(i => i.items);
  const budget = data.budget.filter(b => b.month === month);
  const income = budget.filter(b => b.type === 'Entrada').reduce((s, b) => s + b.amount, 0);
  const fixed = budget.filter(b => b.type === 'Despesa fixa').reduce((s, b) => s + b.amount, 0);
  const variable = items.reduce((s, i) => s + i.amount, 0);
  const split = Object.fromEntries(categories.map(c => [c, items.filter(i => i.category === c).reduce((s, i) => s + i.amount, 0)]));
  const pending = data.refunds.filter(r => r.month === month).reduce((s, r) => s + Math.max(0, r.expected - r.received), 0);
  return { income, fixed, variable, balance: income - fixed - variable, split, pending };
}
export function seed(month = currentMonth()) {
  const descriptions = [
    ['Mercado Central', 48690, 'Compartilhados'], ['Restaurante da Vila', 18450, 'Compartilhados'],
    ['Farmácia', 9270, 'Eri'], ['Café do Centro', 3840, 'Rinaldo'],
    ['Compras para casa', 25990, 'Compartilhados'], ['Streaming', 4590, 'Outros'],
    ['Livraria', 8990, 'Eri'], ['Transporte', 7280, 'Rinaldo']
  ];
  const data = { version: 1, invoices: [], budget: [], refunds: [] };
  for (let offset = -5; offset <= 0; offset++) {
    const m = monthOffset(month, offset);
    const factor = [0.81, 0.92, 0.75, 1.08, 0.94, 1][offset + 5];
    const items=descriptions.map(([description, amount, category], index) => ({
        id: uid(), description, amount: Math.round(amount * factor), category,
        date: `${m}-${String(index + 3).padStart(2, '0')}`, note: ''
      }));
    data.invoices.push({ id: uid(), month: m, card: 'Cartão principal · 5385', confirmed: true,
      total:items.reduce((sum,item)=>sum+item.amount,0), items });
    data.budget.push(
      { id: uid(), month: m, type: 'Entrada', description: 'Renda do casal', amount: 1250000 },
      { id: uid(), month: m, type: 'Despesa fixa', description: 'Aluguel', amount: 320000 },
      { id: uid(), month: m, type: 'Despesa fixa', description: 'Contas de consumo', amount: 68500 }
    );
  }
  data.refunds.push({ id: uid(), description: 'Devolução de compra', month, expected: 15990, received: 5000 },
    { id: uid(), description: 'Reembolso de transporte', month, expected: 8200, received: 0 });
  return data;
}
export function suggestCategory(description, card, invoices) {
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const matches = invoices.filter(i => i.confirmed && i.card === card).flatMap(i => i.items
    .filter(t => normalize(t.description) === normalize(description)).map(t => t.category));
  return matches.length && new Set(matches).size === 1 ? matches[0] : '';
}
