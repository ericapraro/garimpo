/**
 * Promobit (promobit.com.br) — ofertas moderadas pela equipe.
 *
 * Lê o JSON do Next.js (__NEXT_DATA__) das páginas públicas: a home e /promocoes/loja/<slug>/.
 * A API (api.promobit.com.br) e a busca (/buscar) são proibidas no robots.txt, então não são usadas:
 * a busca por texto do Promobit é feita aqui no app, em cima do que foi carregado.
 */
import { http } from '../http';
import { collect, nextData, num, parseHtml, str } from './extract';
import { makeDeal } from './deal';
import type { Deal, SourcePage } from '../types';

const SITE = 'https://www.promobit.com.br';
const IMG = 'https://i.promobit.com.br/268';

type Obj = Record<string, unknown>;

/** Aceita camelCase (página) e snake_case (versões antigas) */
function pick(o: Obj, camel: string): unknown {
  if (camel in o) return o[camel];
  const snake = camel.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
  return o[snake];
}

function photo(p: string | null): string | null {
  if (!p) return null;
  if (p.startsWith('http')) return p;
  return IMG + (p.startsWith('/') ? p : '/' + p);
}

function coupon(v: unknown): string | null {
  if (typeof v === 'string') return v.trim() || null;
  if (v && typeof v === 'object') {
    const o = v as Obj;
    return str(o.code) ?? str(o.couponCode) ?? str(o.coupon_code);
  }
  return null;
}

const DEAD = new Set(['EXPIRED', 'FINISHED', 'INACTIVE', 'REJECTED', 'DELETED']);

function toDeal(o: Obj): Deal | null {
  const title = str(pick(o, 'offerTitle'));
  const price = num(pick(o, 'offerPrice'));
  const id = pick(o, 'offerId');
  const slug = str(pick(o, 'offerSlug'));
  if (!title || price == null || id == null) return null;
  const status = (str(pick(o, 'offerStatusName')) ?? '').toUpperCase();
  if (DEAD.has(status)) return null;
  const img = photo(str(pick(o, 'offerPhoto')));
  const rawTags = pick(o, 'offerTags');
  const tags = Array.isArray(rawTags) ? rawTags.map((t) => str((t as Obj)?.name) ?? '').filter(Boolean) : [];
  return makeDeal({
    source: 'promobit',
    rawId: String(id),
    title,
    price,
    oldPrice: num(pick(o, 'offerOldPrice')),
    discountPct: num(pick(o, 'offerDiscontPercentage')) ?? num(pick(o, 'offerDiscountPercentage')),
    startingAt: str(pick(o, 'offerPriceType')) === 'STARTING_AT',
    storeName: str(pick(o, 'storeName')),
    storeDomain: str(pick(o, 'storeDomain')),
    image: img,
    imageLarge: img,
    storeUrl: `${SITE}/Redirect/to/${String(id)}/`,
    dealUrl: slug ? `${SITE}/oferta/${slug.replace(/^\/+|\/+$/g, '')}/` : `${SITE}/oferta/${String(id)}/`,
    coupon: coupon(pick(o, 'offerCoupon')),
    freeShipping: /frete gr[aá]tis/i.test(title) || pick(o, 'offerFreeShipping') === true || tags.some((t) => /frete gr[aá]tis/i.test(t)),
    tags,
    heat: num(pick(o, 'offerLikes')) ?? 0,
    publishedAt: str(pick(o, 'offerPublished')),
  });
}

const looksLikeOffer = (o: Obj) => ('offerTitle' in o && 'offerPrice' in o) || ('offer_title' in o && 'offer_price' in o);

function fromHtml(html: string): Deal[] {
  const data = nextData(parseHtml(html));
  if (!data) return [];
  return collect<Obj>(data, looksLikeOffer)
    .map(toDeal)
    .filter((d): d is Deal => !!d);
}

export async function promobitHome(): Promise<SourcePage> {
  return { deals: fromHtml(await http.text(`${SITE}/`)), hasMore: false };
}

export async function promobitStore(slug: string): Promise<SourcePage> {
  return { deals: fromHtml(await http.text(`${SITE}/promocoes/loja/${slug}/`)), hasMore: false };
}

/** Exposto para testes */
export const _promobit = { toDeal, fromHtml };
