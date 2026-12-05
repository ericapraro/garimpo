<template>
  <q-dialog v-model="open" position="bottom">
    <div class="g-sheet sheet">
      <div class="grip" />
      <header class="head">
        <h2 class="display">Filtros</h2>
        <button v-if="activeCount" type="button" class="link" @click="clear">Limpar tudo</button>
      </header>

      <div class="scroll">
        <section>
          <h3>Lojas</h3>
          <p class="hint">Nenhuma marcada mostra todas.</p>
          <div class="wrap">
            <button
              v-for="s in deals.storeOptions"
              :key="s.key"
              type="button"
              class="g-pill"
              :aria-pressed="f.stores.includes(s.key)"
              @click="toggleStore(s.key)"
            >
              <i class="store-dot" :style="{ background: storeColor(s.key) }" />
              {{ s.name }}
              <span v-if="s.count" class="count num">{{ s.count }}</span>
            </button>
          </div>
        </section>

        <section>
          <h3>Sua região</h3>
          <p class="hint">Pelando e Promobit mostram o preço de quem postou. Ofertas regionais ganham um aviso, e as de outro estado podem ficar escondidas.</p>
          <div class="region-row">
            <label class="uf-select">
              <q-icon name="location_on" size="20px" />
              <select :value="prefs.uf ?? ''" aria-label="Seu estado" @change="onUf">
                <option value="">Escolha o estado</option>
                <option v-for="(name, code) in UFS" :key="code" :value="code">{{ name }} ({{ code }})</option>
              </select>
              <q-icon name="expand_more" size="20px" />
            </label>
            <button type="button" class="g-pill" :disabled="detecting" @click="detect(true)">
              <q-icon name="my_location" size="18px" />
              {{ detecting ? 'Procurando…' : 'Localizar' }}
            </button>
          </div>
          <p v-if="prefs.ufSource" class="hint src">{{ prefs.ufSource === 'gps' ? 'Pela localização do aparelho.' : 'Escolhido por você.' }}</p>
          <label class="switch">
            <span>
              Esconder regionais de outros estados
              <small>Quando quem postou disse para qual estado é o preço</small>
            </span>
            <q-toggle v-model="f.hideOtherRegions" color="primary" />
          </label>
        </section>

        <section>
          <h3>Preço</h3>
          <div class="price-inputs">
            <label class="money">
              <span>De</span>
              <i>R$</i>
              <input :value="f.priceMin ?? ''" inputmode="decimal" placeholder="0" aria-label="Preço mínimo" @change="setPrice('priceMin', $event)" />
            </label>
            <label class="money">
              <span>Até</span>
              <i>R$</i>
              <input :value="f.priceMax ?? ''" inputmode="decimal" placeholder="sem limite" aria-label="Preço máximo" @change="setPrice('priceMax', $event)" />
            </label>
          </div>
        </section>

        <section>
          <div class="row-between">
            <h3>Desconto mínimo</h3>
            <span class="val num">{{ f.minDiscount ? `${f.minDiscount}% ou mais` : 'Qualquer' }}</span>
          </div>
          <q-slider v-model="f.minDiscount" :min="0" :max="80" :step="5" color="primary" track-size="4px" thumb-size="22px" aria-label="Desconto mínimo" />
          <p v-if="f.minDiscount" class="hint">Ofertas sem desconto informado ficam de fora.</p>
        </section>

        <section>
          <h3>Kits e variações</h3>
          <div class="seg" role="radiogroup" aria-label="Kits">
            <button v-for="o in kitOptions" :key="o.value" type="button" role="radio" :aria-checked="f.kitMode === o.value" @click="f.kitMode = o.value">
              {{ o.label }}
            </button>
          </div>
          <label class="switch">
            <span>
              Esconder preços "a partir de"
              <small>Anúncios com várias opções e preços diferentes</small>
            </span>
            <q-toggle v-model="f.hideStartingAt" color="primary" />
          </label>
        </section>

        <section>
          <h3>Mais filtros</h3>
          <label class="switch">
            <span>Só com cupom</span>
            <q-toggle v-model="f.onlyCoupon" color="primary" />
          </label>
          <label class="switch">
            <span>Só frete grátis</span>
            <q-toggle v-model="f.onlyFreeShipping" color="primary" />
          </label>
          <div class="sources">
            <span class="label">Fontes</span>
            <button
              v-for="(name, key) in SOURCE_NAMES"
              :key="key"
              type="button"
              class="g-pill"
              :aria-pressed="f.sources.includes(key)"
              @click="toggleSource(key)"
            >
              {{ name }}
            </button>
          </div>
        </section>

        <section>
          <h3>Esconder ofertas com</h3>
          <p class="hint">Some com anúncios que tenham essas palavras no título.</p>
          <form class="term-input" @submit.prevent="addTerm">
            <input v-model="term" placeholder="Ex.: usado, vitrine" enterkeyhint="done" aria-label="Palavra para esconder" />
            <button type="submit" :disabled="!term.trim()" aria-label="Adicionar palavra">
              <q-icon name="add" size="20px" />
            </button>
          </form>
          <div class="wrap">
            <button v-for="t in f.hiddenTerms" :key="t" type="button" class="g-pill is-on" @click="removeTerm(t)">
              {{ t }}
              <q-icon name="close" size="16px" />
            </button>
            <button v-for="t in suggestions" :key="'s-' + t" type="button" class="g-pill suggest" @click="pushTerm(t)">
              <q-icon name="add" size="16px" />
              {{ t }}
            </button>
          </div>
        </section>
      </div>

      <footer class="foot">
        <button type="button" class="btn-apply" @click="open = false">
          {{ deals.visible.length ? `Ver ${deals.visible.length} ${deals.visible.length === 1 ? 'oferta' : 'ofertas'}` : 'Nenhuma oferta com esses filtros' }}
        </button>
      </footer>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { tap } from '@/composables/useActions';
import { useBackClose } from '@/composables/useBackStack';
import { useRegion } from '@/composables/useRegion';
import { UFS } from '@/services/region';
import { activeFilterCount } from '@/services/filter';
import { storeColor } from '@/services/stores';
import type { KitMode, SourceId } from '@/services/types';
import { SOURCE_NAMES, useDeals } from '@/stores/deals';
import { usePrefs } from '@/stores/prefs';

const open = defineModel<boolean>({ required: true });
useBackClose(open);

const prefs = usePrefs();
const deals = useDeals();
const f = computed(() => prefs.filters);
const activeCount = computed(() => activeFilterCount(prefs.filters));

const kitOptions: Array<{ value: KitMode; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'only', label: 'Só kits' },
  { value: 'hide', label: 'Sem kits' },
];

const { detect, detecting, setManual } = useRegion();

function onUf(e: Event) {
  setManual((e.target as HTMLSelectElement).value || null);
}

const term = ref('');
const SUGGESTED = ['usado', 'recondicionado', 'vitrine', 'seminovo', 'cartão'];
const suggestions = computed(() => SUGGESTED.filter((s) => !f.value.hiddenTerms.includes(s)));

function toggleStore(key: string) {
  tap();
  prefs.toggleStore(key);
}

function toggleSource(key: SourceId) {
  const s = f.value.sources;
  if (s.includes(key) && s.length === 1) return; // pelo menos uma fonte
  f.value.sources = s.includes(key) ? s.filter((x) => x !== key) : [...s, key];
}

function setPrice(field: 'priceMin' | 'priceMax', e: Event) {
  const raw = (e.target as HTMLInputElement).value.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.');
  const v = raw ? Number(raw) : null;
  f.value[field] = v != null && Number.isFinite(v) && v > 0 ? v : null;
}

function pushTerm(t: string) {
  const v = t.trim().toLowerCase();
  if (v && !f.value.hiddenTerms.includes(v)) f.value.hiddenTerms = [...f.value.hiddenTerms, v];
}

function addTerm() {
  term.value.split(',').forEach(pushTerm);
  term.value = '';
}

function removeTerm(t: string) {
  f.value.hiddenTerms = f.value.hiddenTerms.filter((x) => x !== t);
}

function clear() {
  tap('medium');
  prefs.resetFilters();
}
</script>

<style scoped lang="scss">
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 20px 10px;

  h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }
}

.link {
  border: 0;
  background: none;
  color: var(--ouro);
  font-weight: 650;
  cursor: pointer;
  padding: 8px 0;
}

.scroll {
  overflow-y: auto;
  padding: 0 20px 12px;
  overscroll-behavior: contain;
}

section {
  padding: 18px 0;
  border-top: 1px solid var(--veio);

  &:first-child {
    border-top: 0;
    padding-top: 4px;
  }
}

h3 {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.3;
}

.hint {
  margin: -6px 0 12px;
  font-size: 13px;
  color: var(--lodo);
}

.wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.row-between {
  display: flex;
  justify-content: space-between;
  align-items: baseline;

  .val {
    color: var(--ouro);
    font-weight: 650;
    font-size: 14px;
  }
}

.price-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.money {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 52px;
  padding: 0 14px;
  border-radius: 14px;
  background: var(--rocha);
  border: 1px solid transparent;

  &:focus-within {
    border-color: var(--ouro);
  }

  span {
    font-size: 12px;
    color: var(--lodo);
    width: 24px;
  }

  i {
    font-style: normal;
    color: var(--lodo);
    font-size: 14px;
  }

  input {
    min-width: 0;
    flex: 1;
    border: 0;
    outline: 0;
    background: none;
    color: var(--agua);
    font-family: var(--f-display);
    font-size: 18px;
    font-weight: 650;

    &::placeholder {
      color: var(--lodo-2);
      font-family: var(--f-ui);
      font-size: 14px;
      font-weight: 500;
    }
  }
}

.seg {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 4px;
  border-radius: 14px;
  background: var(--rocha);

  button {
    height: 40px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--lodo);
    font-weight: 650;
    cursor: pointer;

    &[aria-checked='true'] {
      background: var(--agua);
      color: var(--leito);
    }
  }
}

.switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  cursor: pointer;

  span {
    font-weight: 560;
  }

  small {
    display: block;
    margin-top: 2px;
    font-size: 12.5px;
    font-weight: 450;
    color: var(--lodo);
  }
}

.sources {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;

  .label {
    font-weight: 560;
    margin-right: auto;
  }
}

.term-input {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;

  input {
    flex: 1;
    height: 46px;
    padding: 0 14px;
    border-radius: 14px;
    border: 1px solid transparent;
    background: var(--rocha);
    color: var(--agua);
    outline: 0;

    &:focus {
      border-color: var(--ouro);
    }

    &::placeholder {
      color: var(--lodo-2);
    }
  }

  button {
    width: 46px;
    border-radius: 14px;
    border: 1px solid var(--veio-forte);
    background: transparent;
    display: grid;
    place-items: center;
    cursor: pointer;

    &:disabled {
      opacity: 0.4;
    }
  }
}

.region-row {
  display: flex;
  gap: 8px;
  align-items: center;

  .g-pill {
    height: 50px;
    flex: none;
  }
}

.uf-select {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 50px;
  padding: 0 12px;
  border-radius: 14px;
  background: var(--rocha);
  color: var(--ouro);

  select {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--agua);
    font: inherit;
    font-weight: 600;
    appearance: none;
    cursor: pointer;
  }

  option {
    background: var(--cascalho);
    color: var(--agua);
  }

  .q-icon:last-child {
    color: var(--lodo);
    pointer-events: none;
  }
}

.src {
  margin: 8px 0 0;
}

.suggest {
  border-style: dashed;
  color: var(--lodo);
}

.foot {
  flex: none;
  display: flex;
  padding: 12px 20px calc(14px + var(--safe-bottom));
  border-top: 1px solid var(--veio);
}

.btn-apply {
  flex: 1;
  height: 52px;
  border: 0;
  border-radius: 16px;
  background: var(--ouro);
  color: var(--leito);
  font-size: 16px;
  font-weight: 720;
  cursor: pointer;
}
</style>
