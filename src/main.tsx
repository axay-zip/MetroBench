import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { installNetworkGuard } from './lib/security/networkGuard';

// Default to Light theme unless user explicitly chose Dark
try {
  const savedTheme = localStorage.getItem('mb_theme');
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
} catch {
  // ignore storage errors
}

// Install runtime zero-exfiltration network guard
installNetworkGuard();

// Register offline Service Worker for instant repeat loads & air-gapped resilience
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
