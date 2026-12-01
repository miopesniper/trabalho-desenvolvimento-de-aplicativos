const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function parseDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIsoDate(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function toIsoTime(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(date.getHours())}:${p(date.getMinutes())}`;
}

export function parseTime(value: string): Date {
  const [h, m] = value.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export function formatDate(value: string): string {
  const d = parseDate(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatLongDate(value: string): string {
  const d = parseDate(value);
  return `${WEEKDAYS[d.getDay()]}, ${formatDate(value)}`;
}

export function dateBadge(value: string) {
  const d = parseDate(value);
  return { day: String(d.getDate()).padStart(2, '0'), month: MONTHS[d.getMonth()].toUpperCase() };
}

export function formatTime(value: string): string {
  return value.slice(0, 5);
}

export function formatPrice(value: number): string {
  if (!value) return 'Gratuito';
  return `R$ ${value.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function parsePrice(text: string): number {
  const t = text.trim().replace(/^R\$\s*/, '');
  // aceita 1.234,50 ou 149.90
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  if (normalized === '') return 0;
  return Number(normalized);
}

export function priceToInput(value: number): string {
  return value ? value.toFixed(2).replace('.', ',') : '';
}
