import { defineBoot } from '#q-app';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { closeTop } from '@/composables/useBackStack';

import '@fontsource-variable/figtree';
import '@fontsource-variable/bricolage-grotesque/standard.css';

export default defineBoot(({ app, router }) => {
  // Ícones: nomes simples ("search") usam Material Symbols Rounded
  app.config.globalProperties.$q.iconMapFn = (name: string) =>
    /^(sym_|mdi-|fa-|img:|svguse:|ion-|eva-)/.test(name) || name.includes(' ') ? undefined : { cls: 'material-symbols-rounded', content: name };

  if (!Capacitor.isNativePlatform()) return;

  void SplashScreen.hide();

  // Voltar do Android: fecha o sheet aberto → volta de tela → minimiza o app
  void App.addListener('backButton', () => {
    if (closeTop()) return;
    if (router.currentRoute.value.path !== '/') {
      router.back();
      return;
    }
    void App.minimizeApp();
  });
});
