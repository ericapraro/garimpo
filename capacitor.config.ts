import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.eric.garimpo',
  appName: 'Garimpo',
  webDir: 'dist/spa',
  backgroundColor: '#0D1513',
  android: {
    backgroundColor: '#0D1513',
  },
  plugins: {
    // Requisições pelas camadas nativas: sem bloqueio de CORS das lojas.
    CapacitorHttp: { enabled: true },
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },
    SplashScreen: {
      launchShowDuration: 0,
      backgroundColor: '#0D1513',
      showSpinner: false,
    },
  },
};

export default config;
