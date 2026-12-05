import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { isNative } from '@/services/http';
import { mockDeals } from '@/services/mock';
import { passes, sortDeals } from '@/services/filter';
import { regionFit } from '@/services/region';
import { mergeDeals } from '@/services/sources/deal';
import { pelandoFeed, pelandoSearch } from '@/services/sources/pelando';
import { promobitHome, promobitStore } from '@/services/sources/promobit';
import { STORES, storeByKey } from '@/services/stores';
import { parseQuery } from '@/services/text';
import type { Deal, SourceId, SourcePage } from '@/services/types';
import { usePrefs } from './prefs';

type Status = 'idle' | 'loading' | 'ok' | 'error';

const CACHE = 'garimpo:cache:v2';
const MAX_ITEMS = 600;

function readCache(): { items: Deal[]; at: number } | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as { items: Deal[]; at: number } | null;
    return c && Array.isArray(c.items) ? c : null;
  } catch {
    return null;
  }
}

export const SOURCE_NAMES: Record<SourceId, string> = { pelando: 'Pelando', promobit: 'Promobit' };

export const useDeals = defineStore('deals', () => {
  const prefs = usePrefs();
  const cached = readCache();

  const items = shallowRef<Deal[]>(cached?.items ?? []);
  const updatedAt = ref<number | null>(cached?.at ?? null);
  const status = ref<Record<SourceId, Status>>({ pelando: 'idle', promobit: 'idle' });
  const query = ref('');
  const page = ref(1);
  const hasMore = ref(true);
  const loading = ref(false);
  const loadingMore = ref(false);
  const demo = ref(false);
  let run = 0;
  const fetchedSlugs = new Set<string>();

  const parsed = computed(() => parseQuery(query.value));

  const visible = computed(() =>
    sortDeals(
      items.value.filter((d) => passes(d, prefs.filters, parsed.value, { userUf: prefs.uf })),
      prefs.sort,
    ),
  );

  /** Quantas ficaram de fora por serem regionais de outro estado */
  const hiddenByRegion = computed(() => {
    if (!prefs.filters.hideOtherRegions || !prefs.uf) return 0;
    const f = { ...prefs.filters, hideOtherRegions: false };
    return items.value.filter((d) => d.region && regionFit(d.region, prefs.uf) === 'other' && passes(d, f, parsed.value, { userUf: prefs.uf })).length;
  });

  /** Lojas presentes no que foi carregado, com quantas ofertas cada (respeitando os outros filtros) */
  const storeCounts = computed(() => {
    const counts = new Map<string, { key: string; name: string; count: number }>();
    for (const d of items.value) {
      if (!passes(d, prefs.filters, parsed.value, { ignoreStores: true, userUf: prefs.uf })) continue;
      const c = counts.get(d.storeKey) ?? { key: d.storeKey, name: d.storeName, count: 0 };
      c.count++;
      counts.set(d.storeKey, c);
    }
    return counts;
  });

  /** Todas as lojas pra escolher: as conhecidas + as que apareceram, ordenadas por quantidade */
  const storeOptions = computed(() => {
    const list = new Map(storeCounts.value);
    for (const s of STORES) if (!list.has(s.key)) list.set(s.key, { key: s.key, name: s.name, count: 0 });
    for (const k of prefs.filters.stores) if (!list.has(k)) list.set(k, { key: k, name: storeByKey(k)?.name ?? k, count: 0 });
    return [...list.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  const errorSources = computed(() => (Object.keys(status.value) as SourceId[]).filter((s) => status.value[s] === 'error'));

  async function track(source: SourceId, job: Promise<SourcePage[]>): Promise<SourcePage[]> {
    status.value = { ...status.value, [source]: 'loading' };
    try {
      const res = await job;
      status.value = { ...status.value, [source]: 'ok' };
      return res;
    } catch (e) {
      console.warn(`[${source}]`, e);
      status.value = { ...status.value, [source]: 'error' };
      return [];
    }
  }

  function enabled(s: SourceId) {
    return prefs.filters.sources.includes(s);
  }

  async function refresh() {
    const my = ++run;
    loading.value = true;
    page.value = 1;
    hasMore.value = true;
    const q = parsed.value.remote;

    // Promobit: home + páginas das lojas escolhidas (ele não tem busca liberada)
    const promobitSlugs = prefs.filters.stores
      .map((k) => storeByKey(k)?.promobit)
      .filter((s): s is string => !!s)
      .slice(0, 6);

    fetchedSlugs.clear();
    promobitSlugs.forEach((s) => fetchedSlugs.add(s));

    const [pel, pro] = await Promise.all([
      enabled('pelando') ? track('pelando', Promise.all([q ? pelandoSearch(q, 1) : pelandoFeed(1)])) : Promise.resolve([]),
      enabled('promobit')
        ? track('promobit', Promise.all([promobitHome(), ...promobitSlugs.map((s) => promobitStore(s).catch(() => ({ deals: [], hasMore: false })))]))
        : Promise.resolve([]),
    ]);
    if (my !== run) return;

    const fresh = [...pel, ...pro].flatMap((p) => p.deals);
    const allFailed = errorSources.value.length > 0 && fresh.length === 0;

    if (allFailed && !isNative) {
      // No navegador sem o proxy do quasar dev, as lojas bloqueiam a consulta: mostra o exemplo.
      demo.value = true;
      items.value = mockDeals();
      hasMore.value = false;
      status.value = { pelando: 'ok', promobit: 'ok' };
    } else if (!allFailed) {
      demo.value = false;
      items.value = mergeDeals([], fresh);
      hasMore.value = pel.some((p) => p.hasMore);
      updatedAt.value = Date.now();
      if (!q) {
        try {
          localStorage.setItem(CACHE, JSON.stringify({ items: items.value.slice(0, 200), at: updatedAt.value }));
        } catch {
          /* sem espaço */
        }
      }
    }
    loading.value = false;
  }

  async function loadMore(): Promise<boolean> {
    if (loadingMore.value || !hasMore.value || demo.value || !enabled('pelando')) {
      hasMore.value = hasMore.value && !demo.value && enabled('pelando');
      return false;
    }
    const my = run;
    loadingMore.value = true;
    const next = page.value + 1;
    const q = parsed.value.remote;
    try {
      const res = q ? await pelandoSearch(q, next) : await pelandoFeed(next);
      if (my !== run) return false;
      const before = items.value.length;
      items.value = mergeDeals(items.value, res.deals).slice(0, MAX_ITEMS);
      page.value = next;
      // Página repetida = acabou
      hasMore.value = res.hasMore && items.value.length > before;
      return items.value.length > before;
    } catch {
      hasMore.value = false;
      return false;
    } finally {
      loadingMore.value = false;
    }
  }

  /** Traz a página no Promobit das lojas marcadas que ainda não foram buscadas */
  async function fetchStores() {
    if (demo.value || !enabled('promobit')) return;
    const slugs = prefs.filters.stores
      .map((k) => storeByKey(k)?.promobit)
      .filter((s): s is string => !!s && !fetchedSlugs.has(s))
      .slice(0, 6);
    if (!slugs.length) return;
    slugs.forEach((s) => fetchedSlugs.add(s));
    const my = run;
    const pages = await Promise.all(slugs.map((s) => promobitStore(s).catch(() => ({ deals: [], hasMore: false }))));
    if (my !== run) return;
    items.value = mergeDeals(items.value, pages.flatMap((p) => p.deals)).slice(0, MAX_ITEMS);
  }

  async function search(q: string) {
    query.value = q;
    await refresh();
  }

  function enableDemo() {
    demo.value = true;
    items.value = mockDeals();
    hasMore.value = false;
    status.value = { pelando: 'ok', promobit: 'ok' };
  }

  return {
    items,
    visible,
    hiddenByRegion,
    storeCounts,
    storeOptions,
    status,
    errorSources,
    query,
    parsed,
    hasMore,
    loading,
    loadingMore,
    updatedAt,
    demo,
    refresh,
    loadMore,
    search,
    fetchStores,
    enableDemo,
  };
});
