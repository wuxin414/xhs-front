import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.xhs.app',
  appName: '小红书',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true,
    allowNavigation: ["http://10.0.2.2:8080","http://10.2.251.240:8080"]
  },
  android: {
    allowMixedContent: true
  }
};

export default config;