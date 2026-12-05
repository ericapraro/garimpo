<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="nugget">
    <path d="M5.6 9.6 10.4 3.8l7.3 2.3 3 7.4-4.8 6.7-8.9-.9-3.3-6.3z" fill="#E9B949" />
    <path d="m10.4 3.8-.9 7 8.2-4.7z" fill="#F6D98A" />
    <path d="m9.5 10.8-5.9 2.2 3.4 6.4z" fill="#B8862A" />
    <path d="m9.5 10.8 6.4 9.6 4.8-6.9z" fill="#D9A73C" />
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 22 });
</script>

<style scoped>
.nugget {
  display: inline-block;
  flex: none;
}
</style>
