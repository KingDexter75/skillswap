import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { SessionsPage } from '@/components/pages/SessionsPage';
import { renderWithProviders } from './render';

const openPlanner = () => {
  renderWithProviders(<SessionsPage />);
  fireEvent.click(screen.getAllByRole('button', { name: /Planifier une session/ })[0]!);
};

describe('SessionsPage', () => {
  it('planifier une session incrémente le compteur À venir', () => {
    openPlanner();
    expect(screen.getByRole('tab', { name: /À venir/ })).toHaveTextContent('5');
    fireEvent.click(screen.getByRole('button', { name: 'Planifier' }));
    expect(screen.getByRole('tab', { name: /À venir/ })).toHaveTextContent('6');
  });

  it("refuse une heure de fin antérieure à l'heure de début", () => {
    openPlanner();
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '13:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Planifier' }));
    expect(screen.getByRole('alert')).toHaveTextContent("L'heure de fin doit être postérieure");
    expect(screen.getByRole('tab', { name: /À venir/ })).toHaveTextContent('5');
  });
});
