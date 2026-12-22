import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { AppDataProvider } from '@/context/AppData';
import { ToastProvider } from '@/components/ui/Toast';
import { demoState } from './demoState';

export const renderWithProviders = (ui: ReactElement, initial = demoState) =>
  render(
    <ToastProvider>
      <AppDataProvider initial={initial}>{ui}</AppDataProvider>
    </ToastProvider>,
  );
