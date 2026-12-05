import { fold } from './text';

/**
 * Preço regional: Pelando e Promobit publicam UM preço, o de quem postou.
 * Não existe "o preço da sua região" nos dados. O que dá pra fazer:
 * descobrir se a oferta é regional e pra qual estado, e comparar com o seu.
 *
 * A comunidade marca assim: "[REGIONAL]", "(Regional)", "[SP][Estoque regional]",
 * "Preço e estoque regional", "Guarulhos SP", "válido para RJ"...
 */

export const UFS: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais',
  PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};

const UF_CODES = Object.keys(UFS);
const UF_ALT = UF_CODES.join('|');

// nome do estado (sem acento) → sigla; os mais longos primeiro ("mato grosso do sul" antes de "mato grosso")
const NAME_TO_UF = Object.entries(UFS)
  .map(([uf, name]) => [fold(name), uf] as const)
  .sort((a, b) => b[0].length - a[0].length);

// com acento: "pará" ≠ "para" (a preposição)
const NAME_WITH_ACCENTS = Object.entries(UFS)
  .map(([uf, name]) => [name.normalize('NFC').toLowerCase(), uf] as const)
  .sort((a, b) => b[0].length - a[0].length);

// Capitais e cidades grandes que aparecem nas descrições ("Guarulhos SP", "BH", "Recife")
const CITY_TO_UF: Array<[RegExp, string]> = [
  [/\b(grande sp|sampa|guarulhos|osasco|campinas|santo andre|sao bernardo|abc paulista|baixada santista|sorocaba|ribeirao preto)\b/, 'SP'],
  [/\b(bh|belo horizonte|contagem|uberlandia|juiz de fora)\b/, 'MG'],
  [/\b(niteroi|baixada fluminense|duque de caxias)\b/, 'RJ'],
  [/\b(curitiba|londrina|maringa)\b/, 'PR'],
  [/\b(porto alegre|caxias do sul)\b/, 'RS'],
  [/\b(florianopolis|floripa|joinville|blumenau)\b/, 'SC'],
  [/\b(salvador)\b/, 'BA'],
  [/\b(recife)\b/, 'PE'],
  [/\b(fortaleza)\b/, 'CE'],
  [/\b(brasilia)\b/, 'DF'],
  [/\b(goiania)\b/, 'GO'],
  [/\b(vitoria|vila velha)\b/, 'ES'],
  [/\b(manaus)\b/, 'AM'],
  [/\b(belem)\b/, 'PA'],
];

const RE_REGIONAL = /\b(regional|regionais|estoque regional|preco regional|disponibilidade regional|consulte (sua|seu) (regiao|cep)|depende do cep|varia(m)? (conforme|por|de acordo com) (a )?(regiao|cep)|lojas fisicas|retirar na loja|retira na loja|retirada na loja)\b/;

export interface RegionInfo {
  regional: boolean;
  /** Estados citados como onde o preço vale */
  ufs: string[];
}

export const NO_REGION: RegionInfo = { regional: false, ufs: [] };

function add(set: Set<string>, uf: string | undefined) {
  if (uf && UFS[uf]) set.add(uf);
}

/** Título: só confia em UF entre colchetes/parênteses ou em MAIÚSCULAS depois de "para/em/válido". */
export function regionFromTitle(title: string): RegionInfo {
  const ufs = new Set<string>();
  // [SP] (RJ) [SP/RJ] [SP e MG]
  for (const m of title.matchAll(/[[(]([A-Za-z]{2}(?:\s*(?:\/|,|e|-)\s*[A-Za-z]{2})*)[\])]/g)) {
    for (const t of m[1]!.split(/\s*(?:\/|,|\be\b|-)\s*/)) add(ufs, t.toUpperCase());
  }
  // "para SP", "válido em RJ", "Grande SP", "- SP" no fim — sigla tem que estar em maiúsculas ("para se", "para pé" não contam)
  const ctx = new RegExp(String.raw`(?:\b(?:para|v[aá]lido (?:em|para)|s[oó] (?:em|para)|apenas (?:em|para)|regi[aã]o|estado de|capital|interior de|grande)\s+|\s[-–]\s*)(${UF_ALT})\b`, 'gi');
  for (const m of title.matchAll(ctx)) if (m[1] === m[1]!.toUpperCase() && m[1] !== 'SE') add(ufs, m[1]);
  const t = fold(title);
  const regional = RE_REGIONAL.test(t) || ufs.size > 0;
  if (regional) {
    for (const [re, uf] of CITY_TO_UF) if (re.test(t)) ufs.add(uf);
  }
  return { regional, ufs: [...ufs] };
}

/** Descrição: mais texto, mais solta. Siglas em MAIÚSCULAS só valem se o texto falar de região/CEP. */
export function regionFromText(text: string): RegionInfo {
  const t = fold(text);
  const talksRegion = RE_REGIONAL.test(t) || /\b(regiao|cep|estado|capital|interior)\b/.test(t);
  if (!talksRegion) return NO_REGION;
  const ufs = new Set<string>();
  for (const m of text.matchAll(new RegExp(String.raw`(^|[\s(\[/,–-])(${UF_ALT})(?=$|[\s)\]/,.!:;–-])`, 'g'))) {
    // "SE" é conjunção em texto todo em maiúsculas: só vale com barra/hífen antes ("Aracaju/SE")
    if (m[2] === 'SE' && !/[/–-]/.test(m[1]!)) continue;
    add(ufs, m[2]);
  }
  const lower = text.normalize('NFC').toLowerCase().replace(/casas bahia/g, '');
  for (const [name, uf] of NAME_WITH_ACCENTS) {
    if (new RegExp(String.raw`(^|[^\p{L}])${name}($|[^\p{L}])`, 'u').test(lower)) ufs.add(uf);
  }
  for (const [re, uf] of CITY_TO_UF) if (re.test(t)) ufs.add(uf);
  return { regional: RE_REGIONAL.test(t) || ufs.size > 0, ufs: [...ufs] };
}

export function mergeRegion(a: RegionInfo, b: RegionInfo): RegionInfo {
  return { regional: a.regional || b.regional, ufs: [...new Set([...a.ufs, ...b.ufs])] };
}

/** Como a oferta se relaciona com o estado do usuário */
export type RegionFit = 'none' | 'mine' | 'other' | 'unknown';

export function regionFit(r: RegionInfo, userUf: string | null): RegionFit {
  if (!r.regional) return 'none';
  if (!r.ufs.length || !userUf) return 'unknown';
  return r.ufs.includes(userUf) ? 'mine' : 'other';
}

// ─── Condições do preço (tags do Promobit e marcações no título) ─────────

const CONDITIONS: Array<[RegExp, string]> = [
  [/\b(amazon prime|prime)\b/, 'Só com Prime'],
  [/\b(nivel 6|meli\+|mercado livre \+)\b/, 'Só Meli+'],
  [/\b(primeira compra|1a compra|1ª compra|novos usuarios|novo usuario)\b/, 'Só na 1ª compra'],
  [/\b(selecionados|selecionadas|contas selecionadas)\b/, 'Só p/ selecionados'],
  [/^app$|\b(no app|pelo app|via app|exclusivo app|so no app)\b/, 'Só no app da loja'],
  [/\b(assinante|socio|membros|cliente ouro|vip)\b/, 'Exige assinatura/clube'],
  [/\b(paypal)\b/, 'Pagando com PayPal'],
  [/\b(compra junto|compre junto)\b/, 'Compra em grupo'],
  [/\b(internacional|importado|taxad[oa])\b/, 'Pode ter imposto de importação'],
  [/\b(pre venda|pre-venda)\b/, 'Pré-venda'],
];

/** tags = nomes das tags do Promobit; title = título */
export function parseConditions(title: string, tags: string[] = []): string[] {
  const out = new Set<string>();
  const sources = [...tags.map(fold), ...[...title.matchAll(/[[(]([^\])]{2,30})[\])]/g)].map((m) => fold(m[1]!))];
  const t = fold(title);
  for (const s of sources) for (const [re, label] of CONDITIONS) if (re.test(s)) out.add(label);
  // no título fora de colchetes, só os inequívocos
  if (/\b(primeira compra|1a compra)\b/.test(t)) out.add('Só na 1ª compra');
  if (/\b(no app|pelo app|so no app)\b/.test(t)) out.add('Só no app da loja');
  return [...out];
}

// ─── Localização do aparelho → estado ────────────────────────────────────

/** "BR-SP" / "São Paulo" → "SP" */
export function ufFromGeocode(iso: string | null | undefined, stateName: string | null | undefined): string | null {
  const m = iso?.match(/^BR-([A-Z]{2})$/);
  if (m && UFS[m[1]!]) return m[1]!;
  if (stateName) {
    const f = fold(stateName);
    const hit = NAME_TO_UF.find(([name]) => name === f);
    if (hit) return hit[1];
  }
  return null;
}
