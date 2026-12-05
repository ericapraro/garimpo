<template>
  <div class="sk" aria-hidden="true">
    <div class="pic shimmer" />
    <div class="lines">
      <div class="l shimmer" style="width: 46%" />
      <div class="l shimmer" style="width: 92%" />
      <div class="l shimmer" style="width: 70%" />
      <div class="l price shimmer" style="width: 38%" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.sk {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 14px;
  padding: 16px;
  border-bottom: 1px solid var(--veio);
}

.pic {
  height: 92px;
  border-radius: var(--r-m);
}

.lines {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-top: 2px;
}

.l {
  height: 11px;
  border-radius: 6px;
}

.price {
  height: 20px;
  margin-top: 4px;
}

.shimmer {
  background: linear-gradient(100deg, var(--cascalho) 30%, var(--rocha) 50%, var(--cascalho) 70%);
  background-size: 300% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}

@keyframes shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0 0;
  }
}
</style>
