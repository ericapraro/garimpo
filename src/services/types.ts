import type { RegionInfo } from './region';

export type SourceId = 'pelando' | 'promobit';

export interface PackInfo {
  /** Quantidade de unidades no anúncio (kit com 6, 3 pares, 12 latas...) */
  units: number | null;
  /** Palavra usada para a unidade, no singular ("lata", "par", "un") */
  unitWord: string | null;
  /** Medida total do anúncio, já somando o kit (ex.: 6 × 350 ml = 2,1 L) */
  measure: { total: number; unit: 'kg' | 'L' } | null;
  /** O anúncio tem variações (cores, tamanhos, "a partir de") */
  variations: boolean;
  /** Texto curto para o selo: "Kit 6 un", "3 pares", "Variações" */
  label: string | null;
}

export interface Deal {
  /** Único entre fontes: "pelando:<id>" / "promobit:<id>" */
  id: string;
  source: SourceId;
  /** Outras fontes que publicaram a mesma oferta */
  alsoOn: SourceId[];
  title: string;
  price: number;
  oldPrice: number | null;
  discountPct: number | null;
  /** Preço "a partir de" (variações com preços diferentes) */
  startingAt: boolean;
  storeKey: string;
  storeName: string;
  image: string | null;
  imageLarge: string | null;
  /** Link direto pra loja, quando a fonte fornece */
  storeUrl: string | null;
  /** Página da oferta no Pelando/Promobit */
  dealUrl: string;
  coupon: string | null;
  freeShipping: boolean;
  /** Temperatura (Pelando) ou curtidas (Promobit) */
  heat: number;
  heatKind: 'degrees' | 'likes';
  /** Pontuação comparável entre fontes, para ordenar por "quentes" */
  score: number;
  publishedAt: string | null;
  pack: PackInfo;
  /** Preço por unidade (ou o próprio preço, se não for kit) */
  unitPrice: number;
  /** Preço por kg/L, quando dá pra calcular */
  measurePrice: number | null;
  /** Preço regional? Pra quais estados? */
  region: RegionInfo;
  /** Condições pro preço valer: Prime, app, 1ª compra... */
  conditions: string[];
  active: boolean;
}

export interface SourcePage {
  deals: Deal[];
  /** Tem mais páginas nessa fonte? */
  hasMore: boolean;
}

export type SortKey = 'recent' | 'hot' | 'price' | 'discount' | 'unit';

export type KitMode = 'all' | 'only' | 'hide';

export interface Filters {
  stores: string[];
  sources: SourceId[];
  priceMin: number | null;
  priceMax: number | null;
  minDiscount: number;
  kitMode: KitMode;
  hideStartingAt: boolean;
  onlyCoupon: boolean;
  onlyFreeShipping: boolean;
  hiddenTerms: string[];
  /** Esconde ofertas regionais marcadas para outro estado */
  hideOtherRegions: boolean;
}
