import { render, screen } from '@testing-library/react';
import { SessionLoading } from './SessionLoading';

describe('SessionLoading', () => {
  it('es un indicador accesible con el texto "Cargando sesión…"', () => {
    render(<SessionLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando sesión…');
  });

  it('el texto es solo para lectores de pantalla', () => {
    render(<SessionLoading />);

    expect(screen.getByText('Cargando sesión…')).toHaveClass('visually-hidden');
  });
});
