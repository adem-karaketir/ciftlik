import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/index.css';
import './styles/app.css';
// Tasarım v2: ortak tokenlar ve görünümler (Klasik'in başlık yazı tipi yalnız o görünümde iner: lib/gorunum.ts)
import './styles/tokens/temel.css';
import './styles/tokens/klasik.css';
import './styles/v2.css';
import './styles/okunakli.css';
import './styles/tamamla.css';
import './styles/karar.css';
import './styles/tokens/cayir.css';
import './styles/tokens/kehribar.css';
import { uygula } from './lib/gorunum';
import App from './App';
import { hataDinle } from './data/sorun';
import { acilisKapat } from './lib/acilis';

uygula();
hataDinle();
const kok = document.getElementById('root')!;
acilisKapat(kok);
createRoot(kok).render(<StrictMode><App /></StrictMode>);

// Sürüm 4.09: uygulama internet yokken de açılsın (yalnız yayındaki sürümde; geliştirme sunucusunda kaydedilmez)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
