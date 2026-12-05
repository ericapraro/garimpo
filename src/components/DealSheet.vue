<template>
  <q-dialog v-model="open" position="bottom" class="deal-dialog">
    <div v-if="deal" class="g-sheet sheet">
      <div class="grip" />
      <div class="scroll">
        <div class="hero">
          <DealThumb class="pic" :src="deal.imageLarge" :alt="deal.title" :store-key="deal.storeKey" :store-name="deal.storeName" />
        </div>

        <div class="meta">
          <span class="store"><i class="store-dot" :style="{ background: storeColor(deal.storeKey) }" />{{ deal.storeName }}</span>
          <span class="src">
            Postado no {{ SOURCE_NAMES[deal.source] }}<template v-if="deal.alsoOn.length"> e no {{ deal.alsoOn.map((s) => SOURCE_NAMES[s]).join(' e ') }}</template>
            <template v-if="ago">, há {{ ago }}</template>
          </span>
        </div>

        <h2 class="title">{{ deal.title }}</h2>

        <div class="price-row">
          <PriceTag :value="deal.price" size="l" :starting-at="deal.startingAt" />
          <div class="was">
            <s v-if="deal.oldPrice" class="num">{{ money(deal.oldPrice) }}</s>
            <span v-if="deal.discountPct" class="disc num">−{{ deal.discountPct }}%</span>
          </div>
        </div>

        <dl v-if="facts.length" class="facts">
          <div v-for="f in facts" :key="f.label" class="fact" :class="f.tone">
            <dt>{{ f.label }}</dt>
            <dd class="num">{{ f.value }}</dd>
          </div>
        </dl>

        <div v-if="deal.conditions?.length" class="conds">
          <span v-for="c in deal.conditions" :key="c" class="cond"><q-icon name="info" size="16px" />{{ c }}</span>
        </div>

        <div v-if="region.regional" class="region" :class="fit">
          <q-icon name="location_on" size="22px" />
          <div>
            <strong>{{ regionTitle }}</strong>
            <p>{{ regionText }}</p>
            <button v-if="!prefs.uf" type="button" :disabled="detecting" @click="detect(true)">
              {{ detecting ? 'Procurando…' : 'Usar minha localização' }}
            </button>
          </div>
        </div>

        <p v-if="deal.pack.variations" class="note">
          <q-icon name="palette" size="18px" />
          O preço pode mudar conforme cor, tamanho ou modelo. Confira a opção na loja.
        </p>

        <button v-if="deal.coupon" type="button" class="coupon" @click="copyText(deal.coupon, 'Cupom copiado')">
          <span class="code">{{ deal.coupon }}</span>
          <span class="copy"><q-icon name="content_copy" size="18px" />Copiar cupom</span>
        </button>

        <section v-if="details.loading || details.description" class="desc">
          <h3>Descrição de quem postou</h3>
          <div v-if="details.loading" class="desc-sk">
            <i /><i /><i />
          </div>
          <template v-else>
            <p :class="{ clamp: !expanded }">{{ details.description }}</p>
            <button v-if="(details.description?.length ?? 0) > 280" type="button" class="more" @click="expanded = !expanded">
              {{ expanded ? 'Ver menos' : 'Ver mais' }}
            </button>
          </template>
        </section>
      </div>

      <div class="actions">
        <button type="button" class="btn-store" @click="openStore">
          <q-icon name="open_in_new" size="20px" />
          Abrir na loja
        </button>
        <div class="row-actions">
          <button type="button" class="btn-ghost" @click="openUrl(deal.dealUrl)">
            Ver no {{ SOURCE_NAMES[deal.source] }}
          </button>
          <button type="button" class="btn-icon" :aria-pressed="saved" :aria-label="saved ? 'Remover dos salvos' : 'Salvar oferta'" @click="toggleSave">
            <q-icon :name="saved ? 'bookmark' : 'bookmark_add'" size="22px" />
          </button>
          <button type="button" class="btn-icon" aria-label="Compartilhar" @click="shareDeal(deal)">
            <q-icon name="share" size="22px" />
          </button>
        </div>
      </div>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import DealThumb from './DealThumb.vue';
import PriceTag from './PriceTag.vue';
import { copyText, openUrl, shareDeal, tap, toast } from '@/composables/useActions';
import { useBackClose } from '@/composables/useBackStack';
import { useRegion } from '@/composables/useRegion';
import { mergeRegion, NO_REGION, regionFit, UFS, type RegionInfo } from '@/services/region';
import { fetchDetails } from '@/services/sources/details';
import { storeColor } from '@/services/stores';
import { money, number, timeAgo } from '@/services/text';
import type { Deal } from '@/services/types';
import { SOURCE_NAMES } from '@/stores/deals';
import { usePrefs } from '@/stores/prefs';

const open = defineModel<boolean>({ required: true });
const props = defineProps<{ deal: Deal | null }>();
useBackClose(open);

const prefs = usePrefs();
const { detect, detecting } = useRegion();

const expanded = ref(false);
const details = reactive<{ loading: boolean; description: string | null; region: RegionInfo }>({
  loading: false,
  description: null,
  region: NO_REGION,
});

watch(
  () => [open.value, props.deal?.id] as const,
  async ([isOpen]) => {
    const d = props.deal;
    if (!isOpen || !d) return;
    expanded.value = false;
    details.loading = true;
    details.description = null;
    details.region = NO_REGION;
    const res = await fetchDetails(d);
    if (props.deal?.id !== d.id) return;
    details.description = res.description;
    details.region = res.region;
    details.loading = false;
  },
  { immediate: true },
);

const region = computed(() => mergeRegion(props.deal?.region ?? NO_REGION, details.region));
const fit = computed(() => regionFit(region.value, prefs.uf));
const ufText = computed(() => region.value.ufs.join(' / '));
const regionTitle = computed(() => {
  if (fit.value === 'mine') return `Preço de ${ufText.value}, o seu estado`;
  return ufText.value ? `Preço de ${ufText.value}` : 'Preço regional';
});
const regionText = computed(() => {
  const mine = prefs.uf ? UFS[prefs.uf] : null;
  if (fit.value === 'mine') return 'Quem postou estava na sua região, mas o valor ainda pode mudar por cidade ou CEP.';
  if (fit.value === 'other')
    return `Você está em ${mine}. Aí o valor pode ser outro, ou o produto pode não estar disponível. Confira na loja com o seu CEP.`;
  if (ufText.value) return 'Defina sua região para comparar. Na loja, informe seu CEP para ver o valor certo.';
  return 'O valor muda conforme a região e quem postou não disse qual. Confira na loja com o seu CEP.';
});
const saved = computed(() => !!props.deal && prefs.isSaved(props.deal.id));
const ago = computed(() => (props.deal ? timeAgo(props.deal.publishedAt) : ''));

const facts = computed(() => {
  const d = props.deal;
  if (!d) return [];
  const out: Array<{ label: string; value: string; tone?: string }> = [];
  if (d.pack.units) out.push({ label: `Cada ${d.pack.unitWord === 'un' ? 'unidade' : d.pack.unitWord}`, value: money(d.unitPrice), tone: 'kit' });
  if (d.pack.label) out.push({ label: 'Quantidade', value: d.pack.label, tone: 'kit' });
  if (d.measurePrice != null && d.pack.measure) {
    const total = d.pack.measure.unit === 'kg' && d.pack.measure.total < 1 ? `${number(d.pack.measure.total * 1000)} g` : d.pack.measure.unit === 'L' && d.pack.measure.total < 1 ? `${number(d.pack.measure.total * 1000)} ml` : `${number(d.pack.measure.total)} ${d.pack.measure.unit}`;
    out.push({ label: `Por ${d.pack.measure.unit === 'kg' ? 'quilo' : 'litro'}`, value: money(d.measurePrice), tone: 'kit' });
    out.push({ label: 'Total', value: total });
  }
  out.push(
    d.heatKind === 'degrees'
      ? { label: 'Temperatura', value: `${d.heat}°`, tone: d.heat >= 500 ? 'hot' : '' }
      : { label: 'Curtidas', value: number(d.heat), tone: d.heat >= 30 ? 'hot' : '' },
  );
  if (d.freeShipping) out.push({ label: 'Entrega', value: 'Frete grátis' });
  return out;
});

function openStore() {
  if (!props.deal) return;
  void openUrl(props.deal.storeUrl ?? props.deal.dealUrl);
}

function toggleSave() {
  if (!props.deal) return;
  const now = prefs.toggleSaved(props.deal);
  tap('medium');
  toast(now ? 'Oferta salva' : 'Removida dos salvos', now ? 'bookmark' : 'bookmark_remove');
}
</script>

<style scoped lang="scss">
.sheet {
  max-height: calc(94vh - var(--safe-top)) !important;
}

.scroll {
  overflow-y: auto;
  padding: 6px 20px 8px;
  overscroll-behavior: contain;
}

.hero .pic {
  width: 100%;
  height: min(42vh, 300px);
  border-radius: 18px;
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 16px;
  font-size: 13px;
  color: var(--lodo);
}

.store {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--agua);
  font-weight: 650;
  font-size: 14px;
}

.title {
  margin: 10px 0 0;
  font-family: var(--f-display);
  font-size: 21px;
  line-height: 1.25;
  font-weight: 620;
  letter-spacing: -0.015em;
}

.price-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 18px;
}

.was {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  padding-bottom: 4px;

  s {
    color: var(--lodo);
    font-size: 14px;
  }
}

.disc {
  padding: 4px 9px 3px;
  border-radius: 8px;
  background: var(--ouro);
  color: var(--leito);
  font-family: var(--f-display);
  font-weight: 780;
  font-size: 16px;
}

.facts {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin: 20px 0 0;
}

.fact {
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--rocha);

  dt {
    font-size: 12px;
    color: var(--lodo);
  }

  dd {
    margin: 2px 0 0;
    font-family: var(--f-display);
    font-size: 17px;
    font-weight: 700;
  }

  &.kit dd {
    color: var(--musgo);
  }

  &.hot dd {
    color: var(--brasa);
  }
}

.conds {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.cond {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: 9px;
  background: var(--rocha);
  color: #c9d6d0;
  font-size: 13px;
  font-weight: 600;
}

.region {
  display: flex;
  gap: 10px;
  margin-top: 14px;
  padding: 14px;
  border-radius: 14px;
  background: var(--ouro-fundo);
  color: var(--ouro-claro);

  .q-icon {
    flex: none;
  }

  strong {
    display: block;
    font-size: 15px;
    font-weight: 700;
  }

  p {
    margin: 4px 0 0;
    font-size: 13.5px;
    line-height: 1.45;
    color: var(--agua);
    opacity: 0.85;
  }

  button {
    margin-top: 10px;
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  &.mine {
    background: var(--musgo-fundo);
    color: var(--musgo);
  }

  &.other {
    background: var(--brasa-fundo);
    color: #ffb09d;
  }
}

.desc {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--veio);

  h3 {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: 0;
    color: var(--lodo);
  }

  p {
    margin: 0;
    white-space: pre-line;
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--agua);

    &.clamp {
      display: -webkit-box;
      -webkit-line-clamp: 6;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }

  .more {
    margin-top: 6px;
    padding: 6px 0;
    border: 0;
    background: none;
    color: var(--ouro);
    font-weight: 650;
    cursor: pointer;
  }
}

.desc-sk {
  display: flex;
  flex-direction: column;
  gap: 8px;

  i {
    height: 11px;
    border-radius: 6px;
    background: var(--rocha);
    animation: pulse 1.2s ease-in-out infinite;

    &:nth-child(2) {
      width: 88%;
    }

    &:nth-child(3) {
      width: 60%;
    }
  }
}

@keyframes pulse {
  50% {
    opacity: 0.5;
  }
}

.note {
  display: flex;
  gap: 8px;
  margin: 14px 0 0;
  font-size: 13.5px;
  color: #a9cdf0;
  line-height: 1.45;

  .q-icon {
    flex: none;
    margin-top: 1px;
  }
}

.coupon {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1.5px dashed var(--ouro);
  background: var(--ouro-fundo);
  cursor: pointer;

  .code {
    font-family: var(--f-display);
    font-size: 18px;
    font-weight: 750;
    letter-spacing: 0.04em;
    color: var(--ouro-claro);
  }

  .copy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 650;
    color: var(--ouro);
  }
}

.actions {
  flex: none;
  padding: 12px 20px calc(14px + var(--safe-bottom));
  border-top: 1px solid var(--veio);
  background: var(--cascalho);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn-store {
  height: 54px;
  border: 0;
  border-radius: 16px;
  background: var(--ouro);
  color: var(--leito);
  font-size: 16px;
  font-weight: 720;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;

  &:active {
    background: var(--ouro-claro);
  }
}

.row-actions {
  display: flex;
  gap: 10px;
}

.btn-ghost {
  flex: 1;
  height: 46px;
  border-radius: 14px;
  border: 1px solid var(--veio-forte);
  background: transparent;
  font-weight: 620;
  cursor: pointer;
}

.btn-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  border: 1px solid var(--veio-forte);
  background: transparent;
  display: grid;
  place-items: center;
  cursor: pointer;

  &[aria-pressed='true'] {
    color: var(--ouro);
    border-color: var(--ouro);
  }
}
</style>
