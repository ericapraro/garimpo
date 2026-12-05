<template>
  <span class="price num" :class="`is-${size}`">
    <span v-if="startingAt" class="from">a partir de</span>
    <span class="cur">R$</span><span class="int">{{ parts.int }}</span><span class="cents">,{{ parts.cents }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { moneyParts } from '@/services/text';

const props = withDefaults(defineProps<{ value: number; size?: 'm' | 'l'; startingAt?: boolean }>(), { size: 'm', startingAt: false });
const parts = computed(() => moneyParts(props.value));
</script>

<style scoped lang="scss">
.price {
  display: inline-flex;
  align-items: baseline;
  font-family: var(--f-display);
  color: var(--agua);
  line-height: 1;
  letter-spacing: -0.02em;
}

.from {
  font-family: var(--f-ui);
  font-size: 12px;
  font-weight: 600;
  color: var(--lodo);
  letter-spacing: 0;
  margin-right: 5px;
}

.cur {
  font-size: 0.5em;
  font-weight: 600;
  margin-right: 2px;
  color: var(--lodo);
}

.int {
  font-weight: 760;
}

.cents {
  font-size: 0.55em;
  font-weight: 650;
  align-self: flex-start;
  margin-top: 0.12em;
}

.is-m {
  font-size: 23px;
}

.is-l {
  font-size: 40px;
}
</style>
