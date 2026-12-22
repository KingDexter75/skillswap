import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import { AppDataProvider } from '@/context/AppData';
import { preload } from '@/components/pages/lazyPages';
import { ToastProvider } from '@/components/ui/Toast';
import { readHash } from '@/hooks/useHashRoute';
import './index.css';

preload(readHash().route);
if (import.meta.env.PROD) window.addEventListener('load', () => void import('@/lib/vitals'));

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable.');

createRoot(container).render(
  <StrictMode>
    <ToastProvider>
      <AppDataProvider>
        <App />
      </AppDataProvider>
    </ToastProvider>
  </StrictMode>,
);
