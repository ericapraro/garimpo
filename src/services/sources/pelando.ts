/**
 * Pelando (pelando.com.br) — maior comunidade de promoções do Brasil.
 *
 * Duas formas de ler, uma reserva da outra:
 *  1. HTML das páginas /recentes, /busca/<termo>: o site é Astro e cada <astro-island>
 *     traz as ofertas em JSON (initialDeals). Se mudar, cai para os cards do HTML.
 *  2. API interna api-web.pelando.com.br/feed/highlights: só pede um id anônimo de visitante.
 */
import { http } from '../http';
import { astroProps, collect, num, parseHtml, str } from './extract';
import { makeDeal } from './deal';
import type { Deal, SourcePage } from '../types';

const SITE = 'https://www.pelando.com.br';
const API = 'https://api-web.pelando.com.br';

const visitorId =
  globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, () => Math.floor(Math.random() * 16).toString(16));

const API_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  Origin: SITE,
  Referer: SITE + '/',
  'x-sosho-unlogged-id': visitorId,
};

type Obj = Record<string, unknown>;

function largestImage(o: Obj): string | null {
  const set = o.imageSrcset;
  if (Array.isArray(set) && set.length) {
    const best = [...set].sort((a, b) => (num((b as Obj).width) ?? 0) - (num((a as Obj).width) ?? 0))[0] as Obj;
    return str(best?.url);
  }
  return str(o.imageUrl);
}

function midImage(o: Obj): string | null {
  const set = o.imageSrcset;
  if (Array.isArray(set) && set.length) {
    const s = set.find((i) => (num((i as Obj).width) ?? 0) >= 200) as Obj | undefined;
    if (s) return str(s.url);
  }
  return str(o.imageUrl);
}

function toDeal(o: Obj): Deal | null {
  const price = num(o.price);
  const slug = str(o.slug);
  const title = str(o.title);
  if (price == null || !slug || !title) return null;
  if (o.kind && o.kind !== 'promotion') return null;
  const store = (o.store ?? {}) as Obj;
  const status = str(o.status);
  return makeDeal({
    source: 'pelando',
    rawId: str(o.id) ?? slug,
    title,
    price,
    discountPct: num(o.discountPercentage),
    storeName: str(store.name),
    image: midImage(o),
    imageLarge: largestImage(o),
    storeUrl: str(o.sourceUrl),
    dealUrl: `${SITE}/d/${slug}`,
    coupon: str(o.couponCode) ?? str(o.code),
    freeShipping: o.freeShipping === true,
    heat: num(o.temperature) ?? 0,
    publishedAt: str(o.firstApprovedAt) ?? str(o.createdAt),
    active: !status || status === 'active',
  });
}

const looksLikeDeal = (o: Obj) => 'slug' in o && 'title' in o && 'price' in o && 'store' in o;

/** Reserva: lê os cards do HTML (classes têm hash, então usa [class*=]). */
function fromCards(doc: Document): Deal[] {
  const out: Deal[] = [];
  doc.querySelectorAll('h3 a[data-deal-id]').forEach((a) => {
    const href = a.getAttribute('href') ?? '';
    if (!href.includes('/d/')) return;
    const card = a.closest('[class*="deal-card_"]') ?? a.closest('li');
    if (!card) return;
    const title = a.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (/\b(cupom|off)\b/i.test(title)) return;
    const price = num(card.querySelector('[class*="deal-card-stamp"]')?.textContent ?? '');
    const storeEl = card.querySelector('[class*="deal-card-store"]');
    const storeName = (storeEl?.querySelector('strong, a')?.textContent ?? storeEl?.textContent ?? '').replace(/\|?\s*vendido por.*/i, '').trim();
    const temp = num(card.querySelector('[class*="deal-card-temperature"] span')?.textContent ?? '');
    const img = card.querySelector('img')?.getAttribute('src') ?? null;
    if (price == null) return;
    const d = makeDeal({
      source: 'pelando',
      rawId: a.getAttribute('data-deal-id') ?? href,
      title,
      price,
      storeName,
      image: img,
      dealUrl: href.startsWith('http') ? href : SITE + href,
      heat: temp ?? 0,
      active: a.getAttribute('data-inactive') !== 'true',
    });
    if (d) out.push(d);
  });
  return out;
}

function fromHtml(html: string): Deal[] {
  const doc = parseHtml(html);
  const objs = collect<Obj>(astroProps(doc), looksLikeDeal);
  const deals = objs.map(toDeal).filter((d): d is Deal => !!d);
  return deals.length ? deals : fromCards(doc);
}

let apiCursor: string | null = null;

async function fromApi(after?: string | null): Promise<SourcePage> {
  const params: Record<string, string> = { scenario: 'Main-Feed', limit: '30' };
  if (after) params.after = after;
  const res = (await http.json(`${API}/feed/highlights`, { headers: API_HEADERS, params })) as Obj;
  const data = (res?.data ?? {}) as Obj;
  const info = (data.pageInfo ?? {}) as Obj;
  apiCursor = str(info.endCursor);
  const deals = collect<Obj>(data.deals ?? res, looksLikeDeal)
    .map(toDeal)
    .filter((d): d is Deal => !!d);
  return { deals, hasMore: info.hasNextPage === true && !!apiCursor };
}

let mode: 'html' | 'api' = 'html';

/** Feed de recentes. page começa em 1. */
export async function pelandoFeed(page: number): Promise<SourcePage> {
  if (page === 1) {
    try {
      const deals = fromHtml(await http.text(`${SITE}/recentes`));
      if (deals.length) {
        mode = 'html';
        return { deals, hasMore: true };
      }
    } catch {
      /* tenta a API */
    }
    mode = 'api';
    return fromApi();
  }
  if (mode === 'api') return fromApi(apiCursor);
  const deals = fromHtml(await http.text(`${SITE}/recentes`, { params: { page: String(page) } }));
  return { deals, hasMore: deals.length > 0 };
}

export async function pelandoSearch(term: string, page: number): Promise<SourcePage> {
  const url = `${SITE}/busca/${encodeURIComponent(term)}`;
  const deals = fromHtml(await http.text(url, page > 1 ? { params: { page: String(page) } } : {}));
  return { deals, hasMore: deals.length > 0 };
}

/** Exposto para testes */
export const _pelando = { toDeal, fromHtml };
