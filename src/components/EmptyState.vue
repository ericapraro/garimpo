<template>
  <div class="empty">
    <q-icon :name="icon" size="34px" class="ic" />
    <p class="title display">{{ title }}</p>
    <p v-if="text" class="text">{{ text }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ icon: string; title: string; text?: string }>();
</script>

<style scoped lang="scss">
.empty {
  padding: 56px 32px 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ic {
  color: var(--lodo-2);
  margin-bottom: 14px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  max-width: 28ch;
}

.text {
  margin: 8px 0 0;
  color: var(--lodo);
  max-width: 34ch;
  line-height: 1.5;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 20px;
}
</style>
