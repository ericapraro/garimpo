<template>
  <div class="h-scroll stores" role="group" aria-label="Lojas">
    <button type="button" class="g-pill" :aria-pressed="!selected.length" @click="clear">Todas</button>
    <button
      v-for="s in chips"
      :key="s.key"
      type="button"
      class="g-pill"
      :aria-pressed="selected.includes(s.key)"
      @click="toggle(s.key)"
    >
      <i class="store-dot" :style="{ background: storeColor(s.key) }" />
      {{ s.name }}
      <span v-if="s.count" class="count num">{{ s.count }}</span>
    </button>
    <button type="button" class="g-pill more" @click="emit('more')">
      <q-icon name="add" size="18px" />
      Outras lojas
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { tap } from '@/composables/useActions';
import { DEFAULT_PINNED, storeByKey, storeColor } from '@/services/stores';
import { useDeals } from '@/stores/deals';
import { usePrefs } from '@/stores/prefs';

const emit = defineEmits<{ more: [] }>();
const prefs = usePrefs();
const deals = useDeals();

const selected = computed(() => prefs.filters.stores);

/** As 4 lojas principais + as escolhidas + as que mais aparecem no momento */
const chips = computed(() => {
  const counts = deals.storeCounts;
  const keys = [...DEFAULT_PINNED, ...selected.value];
  const busiest = [...counts.values()]
    .filter((c) => !keys.includes(c.key) && c.key !== 'outras')
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => c.key);
  return [...new Set([...keys, ...busiest])].map((key) => ({
    key,
    name: storeByKey(key)?.name ?? counts.get(key)?.name ?? key,
    count: counts.get(key)?.count ?? 0,
  }));
});

function toggle(key: string) {
  tap();
  prefs.toggleStore(key);
}

function clear() {
  tap();
  prefs.filters.stores = [];
}
</script>

<style scoped lang="scss">
.stores {
  padding-top: 2px;
  padding-bottom: 2px;
}

.more {
  border-style: dashed;
  color: var(--lodo);
}
</style>
