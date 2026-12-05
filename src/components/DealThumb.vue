<template>
  <div class="thumb" :style="{ '--tint': color }">
    <img v-if="src && !failed" :src="src" :alt="alt" loading="lazy" decoding="async" referrerpolicy="no-referrer" @error="failed = true" />
    <span v-else class="initial display">{{ initial }}</span>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeColor } from '@/services/stores';

const props = defineProps<{ src: string | null; alt: string; storeKey: string; storeName: string }>();
const failed = ref(false);
watch(
  () => props.src,
  () => (failed.value = false),
);
const color = computed(() => storeColor(props.storeKey));
const initial = computed(() => props.storeName.charAt(0).toUpperCase());
</script>

<style scoped lang="scss">
.thumb {
  position: relative;
  border-radius: var(--r-m);
  // fundo claro: a maioria das fotos de produto tem fundo branco
  background: #f2f4f1;
  overflow: hidden;
  display: grid;
  place-items: center;
}

img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 6px;
}

.initial {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 30px;
  font-weight: 800;
  color: var(--tint);
  background: radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--tint) 22%, var(--rocha)), var(--rocha) 70%);
}
</style>
