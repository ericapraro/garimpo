/** Abre a página da oferta e pega a descrição de quem postou (onde costuma estar "preço regional", "válido em SP"...). */
import { http } from '../http';
import { NO_REGION, regionFromText, type RegionInfo } from '../region';
import type { Deal } from '../types';
import { astroProps, collect, nextData, parseHtml, str } from './extract';

export interface DealDetails {
  description: string | null;
  region: RegionInfo;
}

type Obj = Record<string, unknown>;

const cache = new Map<string, DealDetails>();

const DESC_KEY = /^(description|descricao|content|body|text|offerDescription|offerAdditionalInformation|additionalInformation|offerInformation|offerContent)$/i;

function htmlToText(html: string): string {
  const doc = parseHtml(`<div>${html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n')}</div>`);
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}

/** O maior texto "de descrição" dentro do objeto da oferta */
function bestDescription(objs: Obj[]): string | null {
  let best = '';
  for (const o of objs) {
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && DESC_KEY.test(k) && v.length > best.length) best = v;
    }
  }
  return best.trim() ? htmlToText(best) : null;
}

function metaDescription(doc: Document): string | null {
  return str(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')) ?? str(doc.querySelector('meta[name="description"]')?.getAttribute('content'));
}

async function pelando(d: Deal): Promise<string | null> {
  const doc = parseHtml(await http.text(d.dealUrl));
  const rawId = d.id.replace(/^pelando:/, '');
  const slug = d.dealUrl.split('/d/')[1] ?? '';
  const objs = collect<Obj>(astroProps(doc), (o) => o.id === rawId || o.slug === slug);
  return bestDescription(objs) ?? metaDescription(doc);
}

async function promobit(d: Deal): Promise<string | null> {
  const doc = parseHtml(await http.text(d.dealUrl));
  const rawId = d.id.replace(/^promobit:/, '');
  const data = nextData(doc);
  const objs = data ? collect<Obj>(data, (o) => String(o.offerId ?? o.offer_id ?? '') === rawId) : [];
  return bestDescription(objs) ?? metaDescription(doc);
}

export async function fetchDetails(d: Deal): Promise<DealDetails> {
  const hit = cache.get(d.id);
  if (hit) return hit;
  let description: string | null = null;
  try {
    description = d.source === 'pelando' ? await pelando(d) : await promobit(d);
  } catch {
    description = null;
  }
  // descrições genéricas do site não ajudam
  if (description && /maior comunidade de promo|junte-se a n[oó]s/i.test(description) && description.length < 200) description = null;
  const out: DealDetails = { description, region: description ? regionFromText(description) : NO_REGION };
  cache.set(d.id, out);
  return out;
}
