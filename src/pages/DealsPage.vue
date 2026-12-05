<template>
  <q-page class="deals-page">
    <div class="brand">
      <div class="logo">
        <NuggetMark :size="26" />
        <span class="display">garimpo</span>
      </div>
      <button type="button" class="refresh" :class="{ spinning: deals.loading }" aria-label="Atualizar ofertas" @click="refresh()">
        <span class="updated">{{ updatedLabel }}</span>
        <q-icon name="refresh" size="22px" />
      </button>
    </div>

    <div class="controls" :class="{ raised: scrolled }">
      <form class="search-row" role="search" @submit.prevent="submitSearch">
        <label class="search" :class="{ focused }">
          <q-icon name="search" size="22px" />
          <input
            ref="input"
            v-model="draft"
            type="search"
            enterkeyhint="search"
            placeholder="Buscar ofertas"
            aria-label="Buscar ofertas. Use -palavra para excluir e aspas para frase exata."
            @focus="focused = true"
            @blur="onBlur"
          />
          <button v-if="draft && draft === remoteQuery" type="button" class="in-btn" :aria-pressed="isSearchSaved" aria-label="Salvar busca" @click="saveSearch">
            <q-icon :name="isSearchSaved ? 'bookmark' : 'bookmark_add'" size="20px" />
          </button>
          <button v-if="draft" type="button" class="in-btn" aria-label="Limpar busca" @click="clearSearch">
            <q-icon name="close" size="20px" />
          </button>
        </label>
        <button type="button" class="filter-btn" :class="{ on: filterCount }" aria-label="Filtros" @click="filtersOpen = true">
          <q-icon name="tune" size="22px" />
          <span v-if="filterCount" class="badge num">{{ filterCount }}</span>
        </button>
      </form>

      <div v-if="focused && !draft && prefs.savedSearches.length" class="h-scroll saved-searches">
        <button v-for="s in prefs.savedSearches" :key="s" type="button" class="g-pill" @mousedown.prevent @click="runSaved(s)">
          <q-icon name="history" size="16px" />
          {{ s }}
        </button>
      </div>

      <StoreBar @more="filtersOpen = true" />
      <SortTabs />
    </div>

    <q-pull-to-refresh color="primary" bg-color="dark" @refresh="onPull">
      <div v-if="deals.demo" class="banner demo">
        <q-icon name="science" size="18px" />
        <span>Ofertas de exemplo. No navegador as lojas bloqueiam a consulta; no app Android elas são reais.</span>
      </div>

      <div v-else-if="deals.errorSources.length" class="banner warn">
        <q-icon name="cloud_off" size="18px" />
        <span>{{ errorText }}</span>
        <button type="button" @click="refresh()">Tentar de novo</button>
      </div>

      <button v-if="pendingRemote" type="button" class="remote-search" @click="submitSearch">
        <q-icon name="travel_explore" size="20px" />
        <span>Buscar "{{ draft.trim() }}" em todas as ofertas</span>
      </button>

      <div v-if="showSkeleton" class="list">
        <DealSkeleton v-for="i in 7" :key="i" />
      </div>

      <template v-else-if="deals.visible.length">
        <div class="count-line">
          <span class="num">
            {{ deals.visible.length }} {{ deals.visible.length === 1 ? 'oferta' : 'ofertas' }}
            <template v-if="deals.hiddenByRegion">({{ deals.hiddenByRegion }} de outros estados escondidas)</template>
          </span>
          <span v-if="deals.loading" class="loading-dot">Atualizando</span>
          <button v-else type="button" class="uf-btn" @click="filtersOpen = true">
            <q-icon :name="prefs.uf ? 'location_on' : 'location_off'" size="16px" />
            {{ prefs.uf ?? 'Definir região' }}
          </button>
        </div>
        <q-infinite-scroll :offset="600" :disable="!deals.hasMore" @load="onLoad">
          <div class="list">
            <DealRow
              v-for="d in deals.visible"
              :key="d.id"
              :deal="d"
              :now="now"
              :saved="prefs.isSaved(d.id)"
              @open="openDeal(d)"
              @hold="quickSave(d)"
            />
          </div>
          <template #loading>
            <DealSkeleton />
          </template>
        </q-infinite-scroll>
        <p v-if="!deals.hasMore && !deals.demo" class="end">Isso é tudo por agora. Puxe para baixo para atualizar.</p>
      </template>

      <EmptyState v-else-if="deals.items.length" icon="filter_alt_off" :title="emptyTitle" :text="emptyText">
        <button v-if="filterCount" type="button" class="g-pill" @click="prefs.resetFilters()">Limpar filtros</button>
        <button v-if="deals.query" type="button" class="g-pill" @click="clearSearch">Limpar busca</button>
      </EmptyState>

      <EmptyState
        v-else-if="!deals.loading"
        icon="wifi_off"
        title="Não deu para carregar as ofertas"
        text="Confira a internet e tente de novo. Se continuar, as fontes podem estar fora do ar."
      >
        <button type="button" class="g-pill is-on" @click="refresh()">Tentar de novo</button>
      </EmptyState>
    </q-pull-to-refresh>

    <DealSheet v-model="sheetOpen" :deal="current" />
    <FilterSheet v-model="filtersOpen" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import DealRow from '@/components/DealRow.vue';
import DealSheet from '@/components/DealSheet.vue';
import DealSkeleton from '@/components/DealSkeleton.vue';
import EmptyState from '@/components/EmptyState.vue';
import FilterSheet from '@/components/FilterSheet.vue';
import NuggetMark from '@/components/NuggetMark.vue';
import SortTabs from '@/components/SortTabs.vue';
import StoreBar from '@/components/StoreBar.vue';
import { tap, toast } from '@/composables/useActions';
import { useRegion } from '@/composables/useRegion';
import { isNative } from '@/services/http';
import { activeFilterCount } from '@/services/filter';
import { timeAgo } from '@/services/text';
import type { Deal } from '@/services/types';
import { SOURCE_NAMES, useDeals } from '@/stores/deals';
import { usePrefs } from '@/stores/prefs';

defineOptions({ name: 'DealsPage' });

const deals = useDeals();
const prefs = usePrefs();
const region = useRegion();

const draft = ref(deals.query);
const remoteQuery = ref(deals.query);
const focused = ref(false);
const sheetOpen = ref(false);
const filtersOpen = ref(false);
const current = ref<Deal | null>(null);
const scrolled = ref(false);
const now = ref(Date.now());

const filterCount = computed(() => activeFilterCount(prefs.filters));
const showSkeleton = computed(() => deals.loading && !deals.items.length);
const pendingRemote = computed(() => !!draft.value.trim() && draft.value.trim() !== remoteQuery.value && !deals.demo);
const isSearchSaved = computed(() => prefs.savedSearches.includes(draft.value.trim()));

const updatedLabel = computed(() => {
  if (deals.loading) return 'Atualizando';
  if (!deals.updatedAt) return '';
  const a = timeAgo(new Date(deals.updatedAt).toISOString(), now.value);
  return a === 'agora' ? 'Atualizado agora' : `Atualizado há ${a}`;
});

const errorText = computed(() => {
  const names = deals.errorSources.map((s) => SOURCE_NAMES[s]);
  const others = (Object.keys(SOURCE_NAMES) as Array<keyof typeof SOURCE_NAMES>).filter(
    (s) => !deals.errorSources.includes(s) && prefs.filters.sources.includes(s),
  );
  return others.length
    ? `${names.join(' e ')} não respondeu. Mostrando só ${others.map((s) => SOURCE_NAMES[s]).join(' e ')}.`
    : `${names.join(' e ')} não respondeu${names.length > 1 ? 'ram' : ''}.`;
});

const emptyTitle = computed(() => (deals.query ? `Nada para "${deals.query}" com esses filtros` : 'Nenhuma oferta com esses filtros'));
const emptyText = computed(() =>
  prefs.filters.stores.length ? 'Tente incluir mais lojas ou afrouxar preço e desconto.' : 'Afrouxe algum filtro para ver mais ofertas.',
);

// Busca local enquanto digita (instantânea); Enter busca também na fonte
let typing: ReturnType<typeof setTimeout> | undefined;
watch(draft, (v) => {
  clearTimeout(typing);
  typing = setTimeout(() => (deals.query = v.trim()), 180);
});

async function submitSearch() {
  const q = draft.value.trim();
  clearTimeout(typing);
  (document.activeElement as HTMLElement | null)?.blur();
  remoteQuery.value = q;
  window.scrollTo({ top: 0 });
  await deals.search(q);
}

function clearSearch() {
  const hadRemote = !!remoteQuery.value;
  draft.value = '';
  remoteQuery.value = '';
  deals.query = '';
  if (hadRemote) void deals.search('');
}

function runSaved(q: string) {
  draft.value = q;
  void submitSearch();
}

function saveSearch() {
  const q = draft.value.trim();
  if (isSearchSaved.value) {
    prefs.removeSearch(q);
    toast('Busca removida', 'bookmark_remove');
  } else {
    prefs.saveSearch(q);
    toast('Busca salva', 'bookmark');
  }
  tap('medium');
}

function onBlur() {
  setTimeout(() => (focused.value = false), 120);
}

function openDeal(d: Deal) {
  tap();
  current.value = d;
  sheetOpen.value = true;
}

function quickSave(d: Deal) {
  const saved = prefs.toggleSaved(d);
  tap('medium');
  toast(saved ? 'Oferta salva' : 'Removida dos salvos', saved ? 'bookmark' : 'bookmark_remove');
}

async function refresh() {
  await deals.refresh();
  now.value = Date.now();
}

async function onPull(done: () => void) {
  await refresh();
  tap();
  done();
}

async function onLoad(_index: number, done: (stop?: boolean) => void) {
  const more = await deals.loadMore();
  done(!more && !deals.hasMore);
}

// Quando marca uma loja, traz também a página dela no Promobit
let storeTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => [...prefs.filters.stores].sort().join(','),
  () => {
    clearTimeout(storeTimer);
    storeTimer = setTimeout(() => void deals.fetchStores(), 500);
  },
);
watch(
  () => prefs.filters.sources.join(','),
  () => void deals.refresh(),
);

const onScroll = () => (scrolled.value = window.scrollY > 56);
let clock: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  clock = setInterval(() => (now.value = Date.now()), 30_000);
  if (new URLSearchParams(location.search).has('demo')) deals.enableDemo();
  else void refresh();
  if (isNative) void region.onLaunch();
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  clearInterval(clock);
});
</script>

<style scoped lang="scss">
.deals-page {
  padding-bottom: 24px;
}

.brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(14px + var(--safe-top)) 16px 6px 18px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;

  span {
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.045em;
    line-height: 1;
  }
}

.refresh {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 4px 0 10px;
  border: 0;
  background: none;
  color: var(--lodo);
  cursor: pointer;

  .updated {
    font-size: 12.5px;
  }

  &.spinning .q-icon {
    animation: spin 0.9s linear infinite;
    color: var(--ouro);
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.controls {
  position: sticky;
  top: var(--safe-top);
  z-index: 10;
  padding-top: 8px;
  background: var(--leito);
  border-bottom: 1px solid transparent;
  transition: border-color 0.2s, box-shadow 0.2s;
  display: flex;
  flex-direction: column;
  gap: 10px;

  &.raised {
    border-bottom-color: var(--veio);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  }
}

.search-row {
  display: flex;
  gap: 10px;
  padding: 0 16px;
}

.search {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 50px;
  padding: 0 6px 0 14px;
  border-radius: 16px;
  background: var(--cascalho);
  border: 1px solid var(--veio);
  color: var(--lodo);
  transition: border-color 0.15s;

  &.focused {
    border-color: var(--ouro);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: 0;
    background: none;
    color: var(--agua);
    font-size: 16px;

    &::placeholder {
      color: var(--lodo);
    }

    &::-webkit-search-cancel-button {
      display: none;
    }
  }
}

.in-btn {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 12px;
  background: none;
  color: var(--lodo);
  display: grid;
  place-items: center;
  cursor: pointer;

  &[aria-pressed='true'] {
    color: var(--ouro);
  }
}

.filter-btn {
  position: relative;
  width: 50px;
  height: 50px;
  border-radius: 16px;
  border: 1px solid var(--veio);
  background: var(--cascalho);
  display: grid;
  place-items: center;
  cursor: pointer;

  &.on {
    border-color: var(--ouro);
    color: var(--ouro);
  }

  .badge {
    position: absolute;
    top: -5px;
    right: -5px;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    border-radius: 10px;
    background: var(--ouro);
    color: var(--leito);
    font-size: 11.5px;
    font-weight: 800;
    display: grid;
    place-items: center;
    border: 2px solid var(--leito);
  }
}

.saved-searches .g-pill {
  height: 32px;
  font-size: 13px;
  color: var(--lodo);
}

.banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 12px 16px 4px;
  padding: 12px 14px;
  border-radius: 14px;
  font-size: 13.5px;
  line-height: 1.4;

  .q-icon {
    flex: none;
    margin-top: 1px;
  }

  button {
    flex: none;
    margin-left: auto;
    border: 0;
    background: none;
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
    cursor: pointer;
  }

  &.demo {
    background: var(--ouro-fundo);
    color: var(--ouro-claro);
  }

  &.warn {
    background: var(--brasa-fundo);
    color: #ffb09d;
  }
}

.remote-search {
  display: flex;
  align-items: center;
  gap: 10px;
  width: calc(100% - 32px);
  margin: 12px 16px 0;
  padding: 14px;
  border-radius: 14px;
  border: 1px dashed var(--ouro);
  background: var(--ouro-fundo);
  color: var(--ouro-claro);
  font-weight: 620;
  text-align: left;
  cursor: pointer;
}

.count-line {
  display: flex;
  justify-content: space-between;
  padding: 14px 16px 2px;
  font-size: 12.5px;
  color: var(--lodo);
}

.count-line {
  align-items: center;
}

.loading-dot {
  color: var(--ouro);
}

.uf-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--veio-forte);
  background: none;
  color: var(--agua);
  font-size: 12.5px;
  font-weight: 650;
  cursor: pointer;

  .q-icon {
    color: var(--ouro);
  }
}

.end {
  padding: 28px 32px 8px;
  text-align: center;
  color: var(--lodo);
  font-size: 13px;
}
</style>
