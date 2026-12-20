import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { SessionsPage } from '@/components/pages/SessionsPage';
import { renderWithProviders } from './render';

const openPlanner = () => {
  renderWithProviders(<SessionsPage />);
  fireEvent.click(screen.getByRole('button', { name: /Planifier une séance/ }));
};

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('Réservations', () => {
  it('planifier une séance ajoute une demande envoyée, en attente', () => {
    openPlanner();
    expect(screen.getByRole('tab', { name: /Demandes envoyées/ })).toHaveTextContent('1');
    fireEvent.click(screen.getByRole('button', { name: 'Planifier' }));
    expect(screen.getByRole('tab', { name: /Demandes envoyées/ })).toHaveTextContent('2');
  });

  it("refuse une heure de fin antérieure à l'heure de début", () => {
    openPlanner();
    fill('Fin', '13:00');
    fireEvent.click(screen.getByRole('button', { name: 'Planifier' }));
    expect(screen.getByRole('alert')).toHaveTextContent("L'heure de fin doit être postérieure");
    expect(screen.getByRole('tab', { name: /Demandes envoyées/ })).toHaveTextContent('1');
  });

  it('une demande reçue peut être acceptée', async () => {
    renderWithProviders(<SessionsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Détails de la session Bases de données SQL/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Accepter' }));
    expect(screen.getByRole('tab', { name: /Demandes reçues/ })).toHaveTextContent('1');
    expect(screen.getByRole('dialog')).toHaveTextContent('Acceptée');
  });
});
