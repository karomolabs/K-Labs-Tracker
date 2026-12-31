const config = {
  appId: 'com.karomolabs.klabstracker',
  appName: 'K Labs Tracker',
  webDir: 'dist',
  backgroundColor: '#050805',
  server: {
    // Runs bundled assets on https://localhost inside Android WebView so
    // IndexedDB, Firestore persistentLocalCache, and Service Workers work
    // reliably both online and offline (unlike broken file:// URLs).
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#050805',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
