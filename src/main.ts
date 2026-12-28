import './styles/index.css';
import { isNative } from './platform/native.ts';
import { startApp } from './ui/app.ts';

startApp(document.getElementById('app') as HTMLElement);

// Offline support for the website. The desktop app has its files with it already.
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
