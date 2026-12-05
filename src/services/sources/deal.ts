import { parsePack, unitPriceOf, measurePriceOf } from '../pack';
import { mergeRegion, parseConditions, regionFromTitle } from '../region';
import { resolveStore } from '../stores';
import { fold } from '../text';
import type { Deal, SourceId } from '../types';

export interface RawDeal {
  source: SourceId;
  rawId: string;
  title: string;
  price: number;
  oldPrice?: number | null;
  discountPct?: number | null;
  startingAt?: boolean;
  storeName?: string | null;
  storeDomain?: string | null;
  image?: string | null;
  imageLarge?: string | null;
  storeUrl?: string | null;
  dealUrl: string;
  coupon?: string | null;
  freeShipping?: boolean;
  heat?: number;
  publishedAt?: string | null;
  active?: boolean;
  /** Tags da fonte (Promobit): "AMAZON PRIME", "LOJAS FÍSICAS"... */
  tags?: string[];
}

export function makeDeal(r: RawDeal): Deal | null {
  const title = r.title.replace(/\s+/g, ' ').trim();
  if (!title || !Number.isFinite(r.price) || r.price < 1) return null; // < R$1 = cupom sem produto

  const oldPrice = r.oldPrice && r.oldPrice > r.price ? r.oldPrice : null;
  let discountPct = r.discountPct && r.discountPct > 0 && r.discountPct < 100 ? Math.round(r.discountPct) : null;
  if (!discountPct && oldPrice) discountPct = Math.round((1 - r.price / oldPrice) * 100);
  const reconstructedOld = !oldPrice && discountPct ? Math.round((r.price / (1 - discountPct / 100)) * 100) / 100 : null;

  const store = resolveStore(r.storeName, r.storeDomain);
  const pack = parsePack(title, !!r.startingAt);
  const heat = Math.max(0, Math.round(r.heat ?? 0));
  const tags = r.tags ?? [];
  const localOnly = tags.some((t) => /lojas f[ií]sicas|retirar na loja/i.test(t));
  const region = mergeRegion(regionFromTitle(title), { regional: localOnly, ufs: [] });

  return {
    id: `${r.source}:${r.rawId}`,
    source: r.source,
    alsoOn: [],
    title,
    price: r.price,
    oldPrice: oldPrice ?? reconstructedOld,
    discountPct,
    startingAt: !!r.startingAt,
    storeKey: store.key,
    storeName: store.name,
    image: r.image ?? null,
    imageLarge: r.imageLarge ?? r.image ?? null,
    storeUrl: r.storeUrl ?? null,
    dealUrl: r.dealUrl,
    coupon: r.coupon?.trim() || null,
    freeShipping: !!r.freeShipping,
    heat,
    heatKind: r.source === 'pelando' ? 'degrees' : 'likes',
    score: r.source === 'pelando' ? heat : heat * 12,
    publishedAt: r.publishedAt ?? null,
    pack,
    unitPrice: unitPriceOf(r.price, pack),
    measurePrice: measurePriceOf(r.price, pack),
    region,
    conditions: parseConditions(title, tags),
    active: r.active !== false,
  };
}

const STOP = new Set(['com', 'para', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'kit', 'the', 'por', 'no', 'na']);

/** Chave para reconhecer a mesma oferta publicada no Pelando e no Promobit. */
export function sameDealKey(d: Deal): string {
  const words = fold(d.title)
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w))
    .slice(0, 4)
    .join(' ');
  return `${d.storeKey}|${d.price.toFixed(2)}|${words}`;
}

/** Junta listas, sem repetir. Quando a mesma oferta aparece nas duas fontes, fica uma só, marcada. */
export function mergeDeals(existing: Deal[], incoming: Deal[]): Deal[] {
  const byId = new Map(existing.map((d) => [d.id, d]));
  const byKey = new Map(existing.map((d) => [sameDealKey(d), d]));
  for (const d of incoming) {
    if (byId.has(d.id)) {
      byId.set(d.id, { ...d, alsoOn: byId.get(d.id)!.alsoOn });
      continue;
    }
    const key = sameDealKey(d);
    const twin = byKey.get(key);
    if (twin && twin.source !== d.source) {
      // Fica a versão com link direto pra loja; a outra vira "também no..."
      const direct = (x: Deal) => !!x.storeUrl && !x.storeUrl.includes('promobit.com.br');
      const keep = direct(d) && !direct(twin) ? d : twin;
      const other = keep === twin ? d : twin;
      const merged: Deal = {
        ...keep,
        alsoOn: Array.from(new Set([...keep.alsoOn, other.source])),
        coupon: keep.coupon ?? other.coupon,
        oldPrice: keep.oldPrice ?? other.oldPrice,
        discountPct: keep.discountPct ?? other.discountPct,
        image: keep.image ?? other.image,
        imageLarge: keep.imageLarge ?? other.imageLarge,
        score: Math.max(keep.score, other.score),
        region: mergeRegion(keep.region, other.region),
        conditions: [...new Set([...keep.conditions, ...other.conditions])],
      };
      byId.delete(twin.id);
      byId.set(merged.id, merged);
      byKey.set(key, merged);
      continue;
    }
    byId.set(d.id, d);
    byKey.set(key, d);
  }
  return [...byId.values()];
}
