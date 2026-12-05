import { fold, matchesQuery, type ParsedQuery } from './text';
import { regionFit } from './region';
import type { Deal, Filters, SortKey } from './types';

export const DEFAULT_FILTERS: Filters = {
  stores: [],
  sources: ['pelando', 'promobit'],
  priceMin: null,
  priceMax: null,
  minDiscount: 0,
  kitMode: 'all',
  hideStartingAt: false,
  onlyCoupon: false,
  onlyFreeShipping: false,
  hiddenTerms: [],
  hideOtherRegions: true,
};

/** Quantos filtros estão mexidos (para o contador do botão) */
export function activeFilterCount(f: Filters): number {
  let n = 0;
  if (f.stores.length) n++;
  if (f.sources.length < 2) n++;
  if (f.priceMin != null || f.priceMax != null) n++;
  if (f.minDiscount > 0) n++;
  if (f.kitMode !== 'all') n++;
  if (f.hideStartingAt) n++;
  if (f.onlyCoupon) n++;
  if (f.onlyFreeShipping) n++;
  if (f.hiddenTerms.length) n++;
  return n;
}

export function passes(d: Deal, f: Filters, q: ParsedQuery, opts: { ignoreStores?: boolean; userUf?: string | null } = {}): boolean {
  if (!d.active) return false;
  if (f.hideOtherRegions && d.region && regionFit(d.region, opts.userUf ?? null) === 'other') return false;
  if (!f.sources.includes(d.source) && !d.alsoOn.some((s) => f.sources.includes(s))) return false;
  if (!opts.ignoreStores && f.stores.length && !f.stores.includes(d.storeKey)) return false;
  if (f.priceMin != null && d.price < f.priceMin) return false;
  if (f.priceMax != null && d.price > f.priceMax) return false;
  if (f.minDiscount > 0 && (d.discountPct ?? 0) < f.minDiscount) return false;
  if (f.kitMode === 'only' && !d.pack.units) return false;
  if (f.kitMode === 'hide' && d.pack.units) return false;
  if (f.hideStartingAt && d.startingAt) return false;
  if (f.onlyCoupon && !d.coupon) return false;
  if (f.onlyFreeShipping && !d.freeShipping) return false;
  if (f.hiddenTerms.length) {
    const t = fold(d.title);
    if (f.hiddenTerms.some((h) => t.includes(fold(h)))) return false;
  }
  if (q.include.length || q.exclude.length) {
    if (!matchesQuery(`${d.title} ${d.storeName}`, q)) return false;
  }
  return true;
}

const time = (d: Deal) => (d.publishedAt ? Date.parse(d.publishedAt) || 0 : 0);

export function sortDeals(list: Deal[], sort: SortKey): Deal[] {
  const out = [...list];
  switch (sort) {
    case 'hot':
      return out.sort((a, b) => b.score - a.score || time(b) - time(a));
    case 'price':
      return out.sort((a, b) => a.price - b.price);
    case 'discount':
      return out.sort((a, b) => (b.discountPct ?? -1) - (a.discountPct ?? -1) || b.score - a.score);
    case 'unit':
      // kits primeiro quando empatam: é o que a ordenação existe pra mostrar
      return out.sort((a, b) => a.unitPrice - b.unitPrice || (b.pack.units ?? 1) - (a.pack.units ?? 1));
    default:
      return out.sort((a, b) => time(b) - time(a) || b.score - a.score);
  }
}

export const SORT_LABELS: Record<SortKey, string> = {
  recent: 'Recentes',
  hot: 'Mais quentes',
  price: 'Menor preço',
  discount: 'Maior desconto',
  unit: 'Preço por unidade',
};
