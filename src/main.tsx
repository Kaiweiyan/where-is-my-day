import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initInstallPrompt } from './lib/install';
import { initTheme } from './lib/theme';
import './styles.css';

// Ask the browser not to evict IndexedDB under storage pressure (spec: 資料保護).
navigator.storage?.persist?.().catch(() => {});

initTheme();
initInstallPrompt();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
