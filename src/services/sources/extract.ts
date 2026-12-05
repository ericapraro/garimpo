/** Helpers para tirar dados estruturados de páginas Next.js / Astro. */

type Json = unknown;

export function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

/** Next.js: <script id="__NEXT_DATA__">{...}</script> */
export function nextData(doc: Document): Json | null {
  const el = doc.querySelector('script#__NEXT_DATA__');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as Json;
  } catch {
    return null;
  }
}

/** Astro serializa props como [tipo, valor]; tipo 1 = array. */
function unAstro(v: Json): Json {
  if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number') {
    const [type, value] = v as [number, Json];
    if (type === 1 && Array.isArray(value)) return value.map(unAstro);
    if (value && typeof value === 'object' && !Array.isArray(value)) return unAstroObj(value as Record<string, Json>);
    return value;
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) return unAstroObj(v as Record<string, Json>);
  return v;
}

function unAstroObj(o: Record<string, Json>): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const [k, val] of Object.entries(o)) out[k] = unAstro(val);
  return out;
}

/** Astro: <astro-island props="{...}"> */
export function astroProps(doc: Document): Json[] {
  const out: Json[] = [];
  doc.querySelectorAll('astro-island[props]').forEach((el) => {
    try {
      out.push(unAstroObj(JSON.parse(el.getAttribute('props') ?? '{}') as Record<string, Json>));
    } catch {
      /* ignora ilhas que não são JSON */
    }
  });
  return out;
}

/** Percorre qualquer JSON e devolve os objetos que passam no teste. */
export function collect<T extends Record<string, unknown>>(root: Json, test: (o: Record<string, unknown>) => boolean): T[] {
  const out: T[] = [];
  const seen = new Set<unknown>();
  const stack: Json[] = [root];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object' || seen.has(cur)) continue;
    seen.add(cur);
    if (Array.isArray(cur)) {
      for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]);
      continue;
    }
    const o = cur as Record<string, unknown>;
    if (test(o)) out.push(o as T);
    for (const v of Object.values(o)) if (v && typeof v === 'object') stack.push(v);
  }
  return out;
}

export function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}
