import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { readInitialTheme } from './context/AppContext';
import { installNetworkGuard } from './lib/security/networkGuard';

const appTitle = import.meta.env.VITE_APP_TITLE;
if (typeof appTitle === 'string' && appTitle.trim()) {
  document.title = `${appTitle.trim()} — Local Browser Toolkit`;
}

if (readInitialTheme() === 'dark') {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

installNetworkGuard();

// Production builds register the offline worker unless the flag is false or 0.
// Dev removes a worker left behind by an earlier production build.
const swFlag = import.meta.env.VITE_OFFLINE_SW_ENABLED;
const swEnabled = swFlag !== 'false' && swFlag !== '0';
if (import.meta.env.PROD && swEnabled && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
} else if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => {
      reg.unregister();
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
