import { expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AdminContentPage } from '@/components/pages/admin/AdminContentPage';
import { renderWithProviders } from './render';

it('ne retire une ressource publiée qu’après confirmation', async () => {
  renderWithProviders(<AdminContentPage />);
  const button = screen.getAllByRole('button', { name: /^Retirer / })[0]!;
  const name = button.getAttribute('aria-label')!;
  fireEvent.click(button);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuler' }));
  expect(screen.getByRole('button', { name })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retirer' }));
  await waitFor(() => expect(screen.queryByRole('button', { name })).toBeNull());
});
