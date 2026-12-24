import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/index.css';
import '../styles/app.css';
import '../styles/tokens/temel.css';
import '../styles/tokens/klasik.css';
import '../styles/tokens/sakin.css';
import '../styles/tokens/gecis.css';
import '../styles/v2.css';
import '../styles/okunakli.css';
import '../styles/yonetim.css';
import { uygula } from '../lib/gorunum';
import Site from './Site';

uygula();
createRoot(document.getElementById('root')!).render(<StrictMode><Site /></StrictMode>);
