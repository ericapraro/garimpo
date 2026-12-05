<template>
  <q-page class="saved-page">
    <header class="head">
      <h1 class="display">Salvos</h1>
      <div class="seg" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'deals'" @click="tab = 'deals'">
          Ofertas <span class="num">{{ prefs.savedDeals.length }}</span>
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'searches'" @click="tab = 'searches'">
          Buscas <span class="num">{{ prefs.savedSearches.length }}</span>
        </button>
      </div>
    </header>

    <template v-if="tab === 'deals'">
      <div v-if="prefs.savedDeals.length" class="list">
        <p class="tip">Segure uma oferta para remover. O preço é o do momento em que você salvou.</p>
        <DealRow v-for="d in prefs.savedDeals" :key="d.id" :deal="d" @open="openDeal(d)" @hold="remove(d)" />
      </div>
      <EmptyState
        v-else
        icon="bookmark_add"
        title="Nenhuma oferta salva"
        text="Abra uma oferta e toque no marcador, ou segure ela na lista, para guardar aqui."
      >
        <button type="button" class="g-pill is-on" @click="router.push('/')">Ver ofertas</button>
      </EmptyState>
    </template>

    <template v-else>
      <ul v-if="prefs.savedSearches.length" class="searches">
        <li v-for="s in prefs.savedSearches" :key="s">
          <button type="button" class="run" @click="run(s)">
            <q-icon name="search" size="20px" />
            <span>{{ s }}</span>
          </button>
          <button type="button" class="del" :aria-label="`Remover busca ${s}`" @click="prefs.removeSearch(s)">
            <q-icon name="close" size="20px" />
          </button>
        </li>
      </ul>
      <EmptyState
        v-else
        icon="manage_search"
        title="Nenhuma busca salva"
        text='Busque algo na tela de ofertas e toque no marcador do campo. Dica: use -palavra para excluir e "aspas" para frase exata.'
      />
    </template>

    <DealSheet v-model="sheetOpen" :deal="current" />
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import DealRow from '@/components/DealRow.vue';
import DealSheet from '@/components/DealSheet.vue';
import EmptyState from '@/components/EmptyState.vue';
import { tap, toast } from '@/composables/useActions';
import type { Deal } from '@/services/types';
import { useDeals } from '@/stores/deals';
import { usePrefs } from '@/stores/prefs';

const prefs = usePrefs();
const deals = useDeals();
const router = useRouter();
const tab = ref<'deals' | 'searches'>('deals');
const sheetOpen = ref(false);
const current = ref<Deal | null>(null);

function openDeal(d: Deal) {
  tap();
  current.value = d;
  sheetOpen.value = true;
}

function remove(d: Deal) {
  prefs.toggleSaved(d);
  tap('medium');
  toast('Removida dos salvos', 'bookmark_remove');
}

async function run(q: string) {
  await router.push('/');
  await deals.search(q);
}
</script>

<style scoped lang="scss">
.head {
  padding: calc(18px + var(--safe-top)) 16px 8px;

  h1 {
    margin: 0 0 14px 2px;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1;
  }
}

.seg {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 4px;
  border-radius: 14px;
  background: var(--cascalho);

  button {
    height: 40px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--lodo);
    font-weight: 650;
    cursor: pointer;

    span {
      margin-left: 4px;
      opacity: 0.7;
    }

    &[aria-selected='true'] {
      background: var(--rocha);
      color: var(--agua);
    }
  }
}

.tip {
  margin: 10px 16px 0;
  font-size: 12.5px;
  color: var(--lodo);
}

.searches {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--veio);
  }

  .run {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    height: 58px;
    padding: 0 16px;
    border: 0;
    background: none;
    text-align: left;
    font-size: 16px;
    font-weight: 560;
    cursor: pointer;

    .q-icon {
      color: var(--lodo);
    }
  }

  .del {
    width: 52px;
    height: 52px;
    border: 0;
    background: none;
    color: var(--lodo);
    cursor: pointer;
  }
}
</style>
