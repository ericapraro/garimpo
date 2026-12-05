import { fold, slugify } from './text';

export interface StoreDef {
  key: string;
  name: string;
  /** Cor do pontinho que identifica a loja na lista */
  color: string;
  aliases: string[];
  /** Slug da página da loja no Promobit (/promocoes/loja/<slug>/) */
  promobit?: string;
}

/** Lojas conhecidas. As que não estão aqui aparecem com o nome que a fonte mandar. */
export const STORES: StoreDef[] = [
  { key: 'mercadolivre', name: 'Mercado Livre', color: '#FFE14D', aliases: ['mercado livre', 'mercadolivre', 'meli', 'mercado livre full'], promobit: 'mercado-livre' },
  { key: 'amazon', name: 'Amazon', color: '#FF9F1C', aliases: ['amazon', 'amazon br', 'amazon brasil'], promobit: 'amazon' },
  { key: 'shopee', name: 'Shopee', color: '#FF5A36', aliases: ['shopee'], promobit: 'shopee' },
  { key: 'aliexpress', name: 'AliExpress', color: '#FF4D5E', aliases: ['aliexpress', 'ali express', 'aliexpress choice'], promobit: 'aliexpress' },
  { key: 'magalu', name: 'Magalu', color: '#3FA2FF', aliases: ['magazine luiza', 'magalu', 'magazineluiza'], promobit: 'magazine-luiza' },
  { key: 'kabum', name: 'KaBuM!', color: '#FF8A1F', aliases: ['kabum', 'kabum!'], promobit: 'kabum' },
  { key: 'casasbahia', name: 'Casas Bahia', color: '#4C7DFF', aliases: ['casas bahia', 'casasbahia'], promobit: 'casas-bahia' },
  { key: 'americanas', name: 'Americanas', color: '#FF4040', aliases: ['americanas', 'lojas americanas'], promobit: 'americanas' },
  { key: 'carrefour', name: 'Carrefour', color: '#5B8CFF', aliases: ['carrefour'], promobit: 'carrefour' },
  { key: 'netshoes', name: 'Netshoes', color: '#B36BFF', aliases: ['netshoes'], promobit: 'netshoes' },
  { key: 'shein', name: 'Shein', color: '#E8E8E8', aliases: ['shein'] },
  { key: 'temu', name: 'Temu', color: '#FF8A3D', aliases: ['temu'] },
  { key: 'samsung', name: 'Samsung', color: '#6E9BFF', aliases: ['samsung', 'samsung shop'], promobit: 'samsung' },
  { key: 'pontofrio', name: 'Ponto', color: '#9AA5B1', aliases: ['ponto', 'ponto frio', 'pontofrio'] },
  { key: 'fastshop', name: 'Fast Shop', color: '#D94DFF', aliases: ['fast shop', 'fastshop'] },
  { key: 'nike', name: 'Nike', color: '#E8E8E8', aliases: ['nike'] },
  { key: 'centauro', name: 'Centauro', color: '#FF4D4D', aliases: ['centauro'] },
  { key: 'pichau', name: 'Pichau', color: '#FF5A5A', aliases: ['pichau'] },
  { key: 'terabyte', name: 'Terabyte', color: '#7CC4FF', aliases: ['terabyte', 'terabyteshop'] },
  { key: 'steam', name: 'Steam', color: '#8FB8DE', aliases: ['steam'] },
  { key: 'epic', name: 'Epic Games', color: '#CCCCCC', aliases: ['epic games', 'epic games store'] },
];

/** As quatro lojas que aparecem primeiro na barra de lojas */
export const DEFAULT_PINNED = ['mercadolivre', 'amazon', 'shopee', 'aliexpress'];

const byAlias = new Map<string, StoreDef>();
for (const s of STORES) {
  byAlias.set(fold(s.name), s);
  for (const a of s.aliases) byAlias.set(fold(a), s);
}

const byKey = new Map(STORES.map((s) => [s.key, s]));

export function storeByKey(key: string): StoreDef | undefined {
  return byKey.get(key);
}

/** Normaliza o nome da loja que veio da fonte para a nossa chave. */
export function resolveStore(name: string | null | undefined, domain?: string | null): { key: string; name: string } {
  const raw = (name ?? '').trim();
  const folded = fold(raw);
  const hit = byAlias.get(folded) ?? (domain ? byAlias.get(fold(domain.replace(/^www\./, '').split('.')[0] ?? '')) : undefined);
  if (hit) return { key: hit.key, name: hit.name };
  // "Amazon Marketplace", "Mercado Livre - Loja X"...
  for (const s of STORES) {
    if (s.aliases.some((a) => folded.startsWith(fold(a) + ' '))) return { key: s.key, name: s.name };
  }
  if (!raw) return { key: 'outras', name: 'Outra loja' };
  return { key: 'x-' + slugify(raw), name: raw };
}

export function storeColor(key: string): string {
  return byKey.get(key)?.color ?? '#8DA29A';
}
