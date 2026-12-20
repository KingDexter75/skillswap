import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { AppDataProvider } from '@/context/AppData';
import { ToastProvider } from '@/components/ui/Toast';

export const renderWithProviders = (ui: ReactElement) =>
  render(
    <ToastProvider>
      <AppDataProvider>{ui}</AppDataProvider>
    </ToastProvider>,
  );
