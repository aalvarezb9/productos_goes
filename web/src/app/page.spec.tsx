import { render, screen } from '@testing-library/react';
import HomePage from './page';

describe('HomePage (prueba de humo de la configuración de pruebas)', () => {
  it('muestra el título de la aplicación', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', { name: 'Catálogo de Productos UPC' }),
    ).toBeInTheDocument();
  });

  it('informa que el Front está en construcción', () => {
    render(<HomePage />);

    expect(screen.getByText('Front en construcción.')).toBeVisible();
  });

  it('usa react-bootstrap: el contenedor lleva la clase container', () => {
    const { container } = render(<HomePage />);

    expect(container.firstElementChild).toHaveClass('container');
  });
});
