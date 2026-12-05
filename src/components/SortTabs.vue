<template>
  <div class="h-scroll tabs" role="tablist" aria-label="Ordenar por">
    <button
      v-for="(label, key) in SORT_LABELS"
      :key="key"
      type="button"
      role="tab"
      class="tab"
      :aria-selected="prefs.sort === key"
      @click="pick(key)"
    >
      {{ label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { tap } from '@/composables/useActions';
import { SORT_LABELS } from '@/services/filter';
import type { SortKey } from '@/services/types';
import { usePrefs } from '@/stores/prefs';

const prefs = usePrefs();

function pick(key: SortKey) {
  if (prefs.sort === key) return;
  tap();
  prefs.sort = key;
  window.scrollTo({ top: 0 });
}
</script>

<style scoped lang="scss">
.tabs {
  gap: 20px;
}

.tab {
  position: relative;
  flex: none;
  height: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--lodo);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    border-radius: 3px 3px 0 0;
    background: var(--ouro);
    transform: scaleX(0);
    transition: transform 0.2s ease;
  }

  &[aria-selected='true'] {
    color: var(--agua);

    &::after {
      transform: scaleX(1);
    }
  }
}
</style>
