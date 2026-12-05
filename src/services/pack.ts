import { fold } from './text';
import type { PackInfo } from './types';

/**
 * Lê o título do anúncio e descobre kits, packs, quantidades e variações.
 *
 *   "Kit 6 Cerveja Heineken 350ml"         → 6 un, 2,1 L
 *   "Kit com 10 pares de meias"            → 10 pares
 *   "Papel Higiênico 32 rolos"             → 32 rolos
 *   "6x Água Mineral 1,5L" / "12x350ml"    → 6 un, 9 L / 12 un, 4,2 L
 *   "Leve 3 pague 2"                       → 3 un
 *   "Camiseta básica várias cores"         → variações
 *   "Jogo de panelas 10 peças"             → 10 peças (sem preço por unidade: é um conjunto)
 */

// palavra encontrada no título → [singular, plural, conta como unidade para preço/un]
const UNIT_WORDS: Record<string, [string, string, boolean]> = {
  unidades: ['un', 'un', true], unidade: ['un', 'un', true], unid: ['un', 'un', true], und: ['un', 'un', true], uns: ['un', 'un', true], un: ['un', 'un', true],
  pcs: ['peça', 'peças', false], pecas: ['peça', 'peças', false], peca: ['peça', 'peças', false],
  pares: ['par', 'pares', true], par: ['par', 'pares', true],
  latas: ['lata', 'latas', true], lata: ['lata', 'latas', true],
  latinhas: ['lata', 'latas', true],
  rolos: ['rolo', 'rolos', true], rolo: ['rolo', 'rolos', true],
  frascos: ['frasco', 'frascos', true], frasco: ['frasco', 'frascos', true],
  garrafas: ['garrafa', 'garrafas', true], garrafa: ['garrafa', 'garrafas', true],
  capsulas: ['cápsula', 'cápsulas', true], capsula: ['cápsula', 'cápsulas', true],
  saches: ['sachê', 'sachês', true], sache: ['sachê', 'sachês', true],
  pacotes: ['pacote', 'pacotes', true], pacote: ['pacote', 'pacotes', true],
  potes: ['pote', 'potes', true], pote: ['pote', 'potes', true],
  barras: ['barra', 'barras', true], barra: ['barra', 'barras', true],
  tabletes: ['tablete', 'tabletes', true],
  caixas: ['caixa', 'caixas', true],
  refis: ['refil', 'refis', true], refil: ['refil', 'refis', true],
  cartuchos: ['cartucho', 'cartuchos', true],
  camisetas: ['camiseta', 'camisetas', true], camisas: ['camisa', 'camisas', true],
  cuecas: ['cueca', 'cuecas', true], calcinhas: ['calcinha', 'calcinhas', true], meias: ['meia', 'meias', true],
  toalhas: ['toalha', 'toalhas', true], pilhas: ['pilha', 'pilhas', true], baterias: ['bateria', 'baterias', true],
  lampadas: ['lâmpada', 'lâmpadas', true], tubos: ['tubo', 'tubos', true], sabonetes: ['sabonete', 'sabonetes', true],
  escovas: ['escova', 'escovas', true], copos: ['copo', 'copos', true], pratos: ['prato', 'pratos', true],
  xicaras: ['xícara', 'xícaras', true], pneus: ['pneu', 'pneus', true], fraldas: ['fralda', 'fraldas', true],
  cervejas: ['cerveja', 'cervejas', true], doses: ['dose', 'doses', true], tiras: ['tira', 'tiras', true],
};
const UNIT_ALT = Object.keys(UNIT_WORDS).sort((a, b) => b.length - a.length).join('|');

const SPEC_AFTER = String.raw`(?!\s*(?:em\s*\d|gb|tb|mb|mah|w\b|v\b|cm|mm|m\b|pol|"|polegadas|kg|g\b|gr\b|ml|l\b|lt|litros?|mp\b|hz|x\s?\d|°|%|anos?|meses|dias|horas))`;

const RE_KIT = new RegExp(String.raw`\b(?:kit|pack|combo|caixa|cx|fardo|leve|lote|conjunto|jogo|pacote)\s*(?:com|c\/|de|c)?\s*(\d{1,3})\b${SPEC_AFTER}(?:\s*(?:de\s+)?(${UNIT_ALT})\b)?`);
const RE_COUNT = new RegExp(String.raw`\b(\d{1,4})\s*(${UNIT_ALT})\b`);
const RE_TIMES_MEASURE = /\b(\d{1,2})\s?x\s?(\d+(?:[.,]\d+)?)\s?(kg|g|gr|ml|l|lt|lts|litros?)\b/;
const RE_TIMES_START = /^(\d{1,2})\s?x\s+(?!sem\b|de\b|no\b|juros\b)(?=[a-z])/;
const RE_LEVE = /\bleve\s+(\d{1,2})\s+pague\s+\d{1,2}\b/;
const RE_MEASURE = /(\d+(?:[.,]\d+)?)\s?(kg|g|gr|gramas|ml|l|lt|lts|litro|litros)\b/;

// Capacidade de aparelho não é "quantidade": não calcular R$/L de fritadeira.
const RE_NOT_CONSUMABLE =
  /\b(fritadeira|air ?fryer|airfryer|geladeira|refrigerador|freezer|frigobar|panela|panelas|caldeirao|mochila|mala|bolsa|caixa termica|cooler|liquidificador|chaleira|garrafa termica|squeeze|copo termico|aspirador|umidificador|purificador|lavadora|lava e seca|maquina|bebedouro|cafeteira|forno|micro-?ondas|balde|organizador|hermetico|herméticos|jarra|lixeira|caixa d.?agua|marmita|travessa|mixer|batedeira|processador|panificadora|sanduicheira|grill|churrasqueira|ventilador|climatizador|tanque|mochilas|galao termico)\b/;

const RE_VARIATIONS = [
  /\b(varias|varios|diversas|diversos|todas as|escolha (?:a |o |sua |seu )?|outras|mais)\s*(cores|tamanhos|modelos|sabores|estampas|opcoes|voltagens|fragrancias|numeracoes|versoes|capacidades)\b/,
  /\b(cores|tamanhos|sabores|modelos|estampas)\s+(sortid[oa]s|variad[oa]s|disponiveis)\b/,
  /\ba partir de\b/,
  /\b(?:pp|p|m)\s*(?:ao|a)\s*(?:gg|xgg|xg|g\d|g)\b/,
  /\b(?:3[3-9]|4[0-5])\s*(?:ao|a)\s*(?:3[4-9]|4[0-8])\b/,
];

function toNumber(s: string): number {
  return Number(s.replace(',', '.'));
}

function measureOf(value: string, unit: string): { total: number; unit: 'kg' | 'L' } | null {
  const v = toNumber(value);
  if (!Number.isFinite(v) || v <= 0) return null;
  switch (unit) {
    case 'kg':
      return { total: v, unit: 'kg' };
    case 'g':
    case 'gr':
    case 'gramas':
      return { total: v / 1000, unit: 'kg' };
    case 'ml':
      return { total: v / 1000, unit: 'L' };
    default:
      return { total: v, unit: 'L' };
  }
}

export function parsePack(title: string, startingAt = false): PackInfo {
  const t = fold(title);
  let units: number | null = null;
  let word: [string, string, boolean] | null = null;
  let perItem: { total: number; unit: 'kg' | 'L' } | null = null;

  const tm = RE_TIMES_MEASURE.exec(t);
  const kit = RE_KIT.exec(t);
  const leve = RE_LEVE.exec(t);
  const count = RE_COUNT.exec(t);
  const start = RE_TIMES_START.exec(t);

  if (tm) {
    units = Number(tm[1]);
    perItem = measureOf(tm[2]!, tm[3]!);
  } else if (leve) {
    units = Number(leve[1]);
  } else if (kit) {
    units = Number(kit[1]);
    if (kit[2]) word = UNIT_WORDS[kit[2]] ?? null;
  } else if (count) {
    units = Number(count[1]);
    word = UNIT_WORDS[count[2]!] ?? null;
  } else if (start) {
    units = Number(start[1]);
  }

  // "Kit 2 camisetas, 5 pares de meias" → o primeiro número manda, mas pegue a palavra se vier depois
  if (units && !word && count && Number(count[1]) === units) word = UNIT_WORDS[count[2]!] ?? null;

  if (units != null && (units < 2 || units > 1000)) {
    units = null;
    word = null;
  }

  // "peças" de um jogo de panelas não são unidades; mas "Kit 3 peças camiseta" são.
  const kitOfPieces = /\bkit\b/.test(t) && !/\b(jogo|conjunto|set|faqueiro|ferramentas?|panelas?|chaves|brocas|soquetes|lego|blocos|quebra-?cabeca)\b/.test(t);
  const countable = word ? word[2] || kitOfPieces : true;

  let measure: PackInfo['measure'] = null;
  if (!RE_NOT_CONSUMABLE.test(t)) {
    if (!perItem) {
      const m = RE_MEASURE.exec(t);
      if (m) perItem = measureOf(m[1]!, m[2]!);
    }
    if (perItem) {
      const total = perItem.total * (units && countable ? units : 1);
      if (total >= 0.03 && total <= 500) measure = { total: Math.round(total * 1000) / 1000, unit: perItem.unit };
    }
  }

  const variations = startingAt || RE_VARIATIONS.some((re) => re.test(t));

  let label: string | null = null;
  if (units) {
    const w = word ?? ['un', 'un', true];
    label = `${units} ${units === 1 ? w[0] : w[1]}`;
  }

  return {
    units: units && countable ? units : null,
    unitWord: units ? (word?.[0] ?? 'un') : null,
    measure,
    variations,
    label,
  };
}

export function unitPriceOf(price: number, pack: PackInfo): number {
  return pack.units ? price / pack.units : price;
}

export function measurePriceOf(price: number, pack: PackInfo): number | null {
  return pack.measure ? price / pack.measure.total : null;
}
