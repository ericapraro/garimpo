<template>
  <article
    class="deal"
    role="button"
    tabindex="0"
    :aria-label="`${deal.title}, ${money(deal.price)} na ${deal.storeName}`"
    @click="emit('open')"
    @keydown.enter="emit('open')"
    v-touch-hold:600.mouse="onHold"
  >
    <DealThumb class="pic" :src="deal.image" :alt="deal.title" :store-key="deal.storeKey" :store-name="deal.storeName">
      <span v-if="deal.discountPct" class="stamp num">−{{ deal.discountPct }}%</span>
    </DealThumb>

    <div class="body">
      <div class="meta">
        <span class="store">
          <i class="store-dot" :style="{ background: color }" />
          <span class="ellipsis">{{ deal.storeName }}</span>
        </span>
        <span class="heat num" :class="{ hot }">
          <q-icon :name="deal.heatKind === 'degrees' ? 'local_fire_department' : 'favorite'" size="15px" />
          {{ heatLabel }}
        </span>
        <span class="when">{{ ago }}</span>
      </div>

      <h3 class="title">{{ deal.title }}</h3>

      <div class="buy">
        <PriceTag :value="deal.price" :starting-at="deal.startingAt" />
        <s v-if="deal.oldPrice" class="old num">{{ money(deal.oldPrice) }}</s>
      </div>

      <div v-if="hasTags" class="tags">
        <span v-if="deal.pack.label" class="tag kit">
          <q-icon name="inventory_2" size="14px" />
          {{ deal.pack.label }}
          <b v-if="deal.pack.units" class="num">{{ money(deal.unitPrice) }} cada</b>
        </span>
        <span v-if="perMeasure" class="tag kit num">{{ perMeasure }}</span>
        <span v-if="deal.pack.variations && !deal.startingAt" class="tag var">
          <q-icon name="palette" size="14px" />
          Variações
        </span>
        <button v-if="deal.coupon" type="button" class="tag coupon" :aria-label="`Copiar cupom ${deal.coupon}`" @click.stop="copyText(deal.coupon!, 'Cupom copiado')">
          <q-icon name="confirmation_number" size="14px" />
          {{ deal.coupon }}
        </button>
        <span v-if="fit !== 'none'" class="tag reg" :class="fit">
          <q-icon name="location_on" size="14px" />
          {{ regionLabel }}
        </span>
        <span v-if="deal.conditions?.length" class="tag cond">
          <q-icon name="info" size="14px" />
          {{ deal.conditions[0] }}
        </span>
        <span v-if="deal.freeShipping" class="tag ship">
          <q-icon name="local_shipping" size="14px" />
          Frete grátis
        </span>
      </div>
    </div>

    <q-icon v-if="saved" class="saved" name="bookmark" size="18px" />
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import DealThumb from './DealThumb.vue';
import PriceTag from './PriceTag.vue';
import { copyText } from '@/composables/useActions';
import { NO_REGION, regionFit } from '@/services/region';
import { storeColor } from '@/services/stores';
import { usePrefs } from '@/stores/prefs';
import { money, number, timeAgo } from '@/services/text';
import type { Deal } from '@/services/types';

const props = defineProps<{ deal: Deal; saved?: boolean; now?: number }>();
const emit = defineEmits<{ open: []; hold: [] }>();

const prefs = usePrefs();
const color = computed(() => storeColor(props.deal.storeKey));
const fit = computed(() => regionFit(props.deal.region ?? NO_REGION, prefs.uf));
const regionLabel = computed(() => {
  const ufs = (props.deal.region ?? NO_REGION).ufs.join('/');
  if (fit.value === 'mine') return `Preço de ${ufs}`;
  if (fit.value === 'other') return `Só ${ufs}`;
  return ufs ? `Regional ${ufs}` : 'Preço regional';
});
const ago = computed(() => timeAgo(props.deal.publishedAt, props.now));
const hot = computed(() => (props.deal.heatKind === 'degrees' ? props.deal.heat >= 500 : props.deal.heat >= 30));
const heatLabel = computed(() => (props.deal.heatKind === 'degrees' ? `${props.deal.heat}°` : number(props.deal.heat)));
const perMeasure = computed(() => {
  const { measurePrice, pack } = props.deal;
  if (measurePrice == null || !pack.measure) return '';
  return `${money(measurePrice)}/${pack.measure.unit}`;
});
const hasTags = computed(
  () =>
    !!(
      props.deal.pack.label ||
      perMeasure.value ||
      props.deal.pack.variations ||
      props.deal.coupon ||
      props.deal.freeShipping ||
      fit.value !== 'none' ||
      props.deal.conditions?.length
    ),
);

function onHold() {
  emit('hold');
}
</script>

<style scoped lang="scss">
.deal {
  position: relative;
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 14px;
  padding: 16px 16px 16px;
  border-bottom: 1px solid var(--veio);
  cursor: pointer;
  user-select: none;
  transition: background-color 0.12s;

  &:active {
    background: var(--cascalho);
  }
}

.pic {
  width: 92px;
  height: 92px;
}

.stamp {
  position: absolute;
  left: 6px;
  bottom: 6px;
  padding: 3px 7px 2px;
  border-radius: 7px;
  background: var(--ouro);
  color: var(--leito);
  font-family: var(--f-display);
  font-size: 13px;
  font-weight: 780;
  letter-spacing: -0.01em;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

.body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: var(--lodo);
  padding-right: 18px;
}

.store {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--agua);
  font-weight: 600;
}

.heat {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  font-weight: 600;

  &.hot {
    color: var(--brasa);
  }
}

.when {
  flex: none;
}

.title {
  margin: 0;
  font-size: 15px;
  line-height: 1.32;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--agua);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.buy {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 2px;
}

.old {
  font-size: 13px;
  padding-bottom: 2px;
  color: var(--lodo);
  text-decoration-thickness: 1px;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 7px;
  border: 0;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;

  b {
    font-weight: 750;
    margin-left: 4px;
  }
}

.kit {
  background: var(--musgo-fundo);
  color: var(--musgo);
}

.var {
  background: rgba(125, 183, 232, 0.12);
  color: #a9cdf0;
}

.coupon {
  background: transparent;
  color: var(--ouro-claro);
  border: 1px dashed rgba(233, 185, 73, 0.6);
  letter-spacing: 0.02em;
  cursor: pointer;
}

.ship {
  background: var(--rocha);
  color: var(--lodo);
}

.reg {
  background: var(--ouro-fundo);
  color: var(--ouro-claro);

  &.mine {
    background: var(--musgo-fundo);
    color: var(--musgo);
  }

  &.other {
    background: var(--brasa-fundo);
    color: #ffb09d;
  }
}

.cond {
  background: var(--rocha);
  color: #c9d6d0;
}

.saved {
  position: absolute;
  top: 14px;
  right: 12px;
  color: var(--ouro);
}
</style>
