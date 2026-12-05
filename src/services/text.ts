/** Minúsculas, sem acento, espaços normalizados. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(s: string): string {
  return fold(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function money(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '';
  return brl.format(v);
}

/** Separa reais e centavos para tipografia do preço */
export function moneyParts(v: number): { int: string; cents: string } {
  const [int, cents] = v.toFixed(2).split('.');
  return { int: Number(int).toLocaleString('pt-BR'), cents: cents ?? '00' };
}

export function number(v: number): string {
  return num.format(v);
}

export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'agora';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d`;
  return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export interface ParsedQuery {
  /** Termos que precisam aparecer (palavras ou "frases") */
  include: string[];
  /** Termos que excluem a oferta (-usado) */
  exclude: string[];
  /** Texto para mandar à busca da fonte (sem os termos excluídos) */
  remote: string;
}

/** Busca com "frase exata" e -exclusão. Ex.: ssd 1tb -usado "nvme gen4" */
export function parseQuery(q: string): ParsedQuery {
  const include: string[] = [];
  const exclude: string[] = [];
  const re = /(-?)"([^"]+)"|(-?)(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(q))) {
    const neg = (m[1] || m[3]) === '-';
    const term = fold(m[2] ?? m[4] ?? '');
    if (!term || term === '-') continue;
    (neg ? exclude : include).push(term);
  }
  return { include, exclude, remote: include.join(' ') };
}

export function matchesQuery(haystack: string, q: ParsedQuery): boolean {
  const h = fold(haystack);
  return q.include.every((t) => h.includes(t)) && !q.exclude.some((t) => h.includes(t));
}
