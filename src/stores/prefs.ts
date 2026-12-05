import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { DEFAULT_FILTERS } from '@/services/filter';
import type { Deal, Filters, SortKey } from '@/services/types';

const KEY = 'garimpo:prefs:v1';

interface Saved {
  uf: string | null;
  ufSource: 'gps' | 'manual' | null;
  locationAsked: boolean;
  filters: Filters;
  sort: SortKey;
  savedDeals: Array<Deal & { savedAt: number }>;
  savedSearches: string[];
}

function load(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
  } catch {
    return {};
  }
}

export const usePrefs = defineStore('prefs', () => {
  const initial = load();

  const filters = ref<Filters>({ ...DEFAULT_FILTERS, ...initial.filters });
  const sort = ref<SortKey>(initial.sort ?? 'recent');
  const savedDeals = ref<Array<Deal & { savedAt: number }>>(initial.savedDeals ?? []);
  const savedSearches = ref<string[]>(initial.savedSearches ?? []);
  /** Estado do usuário (sigla), pela localização ou escolhido à mão */
  const uf = ref<string | null>(initial.uf ?? null);
  const ufSource = ref<'gps' | 'manual' | null>(initial.ufSource ?? null);
  const locationAsked = ref(initial.locationAsked ?? false);

  watch(
    [filters, sort, savedDeals, savedSearches, uf, ufSource, locationAsked],
    () => {
      try {
        localStorage.setItem(
          KEY,
          JSON.stringify({
            filters: filters.value,
            sort: sort.value,
            savedDeals: savedDeals.value,
            savedSearches: savedSearches.value,
            uf: uf.value,
            ufSource: ufSource.value,
            locationAsked: locationAsked.value,
          }),
        );
      } catch {
        /* armazenamento cheio ou indisponível */
      }
    },
    { deep: true },
  );

  function resetFilters() {
    filters.value = { ...DEFAULT_FILTERS, sources: [...DEFAULT_FILTERS.sources], stores: [], hiddenTerms: [] };
  }

  function toggleStore(key: string) {
    const s = filters.value.stores;
    filters.value.stores = s.includes(key) ? s.filter((k) => k !== key) : [...s, key];
  }

  const isSaved = (id: string) => savedDeals.value.some((d) => d.id === id);

  /** Salva ou remove. Devolve true se ficou salvo. */
  function toggleSaved(deal: Deal): boolean {
    if (isSaved(deal.id)) {
      savedDeals.value = savedDeals.value.filter((d) => d.id !== deal.id);
      return false;
    }
    savedDeals.value = [{ ...deal, savedAt: Date.now() }, ...savedDeals.value];
    return true;
  }

  function saveSearch(q: string) {
    const t = q.trim();
    if (!t || savedSearches.value.includes(t)) return;
    savedSearches.value = [t, ...savedSearches.value].slice(0, 30);
  }

  function removeSearch(q: string) {
    savedSearches.value = savedSearches.value.filter((s) => s !== q);
  }

  return { filters, sort, savedDeals, savedSearches, uf, ufSource, locationAsked, resetFilters, toggleStore, isSaved, toggleSaved, saveSearch, removeSearch };
});
