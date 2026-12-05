// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from '#q-app';

export default defineConfig(() => {
  return {
    boot: ['native'],

    css: ['app.scss'],

    extras: ['material-symbols-rounded'],

    build: {
      target: {
        browser: ['es2022', 'chrome100'],
      },
      typescript: {
        strict: true,
        vueShim: true,
      },
      vueRouterMode: 'hash',
    },

    devServer: {
      open: false,
      // No navegador (quasar dev) as lojas bloqueiam CORS; esse proxy resolve.
      // No celular o app usa HTTP nativo e não passa por aqui.
      proxy: {
        '/__proxy/pelando-api': {
          target: 'https://api-web.pelando.com.br',
          changeOrigin: true,
          rewrite: (p: string) => p.replace(/^\/__proxy\/pelando-api/, ''),
          headers: { Origin: 'https://www.pelando.com.br', Referer: 'https://www.pelando.com.br/' },
        },
        '/__proxy/pelando': {
          target: 'https://www.pelando.com.br',
          changeOrigin: true,
          rewrite: (p: string) => p.replace(/^\/__proxy\/pelando/, ''),
        },
        '/__proxy/promobit': {
          target: 'https://www.promobit.com.br',
          changeOrigin: true,
          rewrite: (p: string) => p.replace(/^\/__proxy\/promobit/, ''),
        },
      },
    },

    framework: {
      config: {
        dark: true,
        brand: {
          primary: '#E9B949',
          secondary: '#8BD3B0',
          accent: '#FF7A5C',
          dark: '#15201D',
          'dark-page': '#0D1513',
          positive: '#8BD3B0',
          negative: '#FF6B6B',
          info: '#7DB7E8',
          warning: '#E9B949',
        },
        notify: { position: 'top', timeout: 1800 },
      },
      iconSet: 'material-symbols-rounded',
      lang: 'pt-BR',
      plugins: ['Notify'],
    },

    animations: [],

    capacitor: {
      hideSplashscreen: true,
    },
  };
});
