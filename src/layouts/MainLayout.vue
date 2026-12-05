<template>
  <q-layout view="hHh lpR fFf">
    <div class="status-shield" aria-hidden="true" />

    <q-page-container>
      <router-view v-slot="{ Component }">
        <keep-alive include="DealsPage">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </q-page-container>

    <q-footer class="nav-wrap">
      <nav class="nav" aria-label="Navegação principal">
        <router-link to="/" class="item" active-class="" exact-active-class="on">
          <q-icon :name="route.path === '/' ? 'sell' : 'sell'" size="24px" />
          <span>Ofertas</span>
        </router-link>
        <router-link to="/salvos" class="item" active-class="" exact-active-class="on">
          <span class="ic">
            <q-icon name="bookmarks" size="24px" />
            <span v-if="prefs.savedDeals.length" class="dot num">{{ prefs.savedDeals.length }}</span>
          </span>
          <span>Salvos</span>
        </router-link>
      </nav>
    </q-footer>
  </q-layout>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { usePrefs } from '@/stores/prefs';

const route = useRoute();
const prefs = usePrefs();
</script>

<style scoped lang="scss">
.status-shield {
  position: fixed;
  inset: 0 0 auto 0;
  height: var(--safe-top);
  background: var(--leito);
  z-index: 3000;
}

.nav-wrap {
  background: rgba(13, 21, 19, 0.92);
  backdrop-filter: blur(14px);
  border-top: 1px solid var(--veio);
}

.nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 6px 24px calc(6px + var(--safe-bottom));
}

.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0;
  color: var(--lodo);
  text-decoration: none;
  font-size: 12px;
  font-weight: 650;

  .q-icon {
    padding: 3px 18px;
    border-radius: 999px;
    transition: background-color 0.2s, color 0.2s;
  }

  &.on {
    color: var(--agua);

    .q-icon {
      background: var(--ouro-fundo);
      color: var(--ouro);
    }
  }
}

.ic {
  position: relative;
}

.dot {
  position: absolute;
  top: -2px;
  right: 8px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 9px;
  background: var(--brasa);
  color: var(--leito);
  font-size: 11px;
  font-weight: 800;
  display: grid;
  place-items: center;
}
</style>
