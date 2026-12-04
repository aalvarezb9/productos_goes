import { isValidElement, type ReactNode } from 'react';
import { GlobalSpinner } from '@/components/GlobalSpinner';
import { ToastHost } from '@/components/ToastHost';
import RootLayout, { metadata } from './layout';

/** Cuenta cuántas veces aparece un componente en el árbol que devuelve el layout. */
function countElements(node: ReactNode, type: unknown): number {
  if (Array.isArray(node)) {
    return node.reduce<number>(
      (total, child: ReactNode) => total + countElements(child, type),
      0,
    );
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) {
    return 0;
  }
  return (
    (node.type === type ? 1 : 0) + countElements(node.props.children, type)
  );
}

describe('RootLayout', () => {
  it('declara el idioma español y el título de la aplicación', () => {
    const tree = RootLayout({ children: null });

    expect(tree.props).toMatchObject({ lang: 'es' });
    expect(metadata.title).toBe('Catálogo de Productos UPC');
  });

  it('monta el indicador de carga una sola vez, para que cubra toda la aplicación', () => {
    const tree = RootLayout({ children: <p>contenido</p> });

    expect(countElements(tree, GlobalSpinner)).toBe(1);
  });

  it('monta el contenedor de toasts una sola vez, para que cualquier pantalla pueda avisar', () => {
    const tree = RootLayout({ children: <p>contenido</p> });

    expect(countElements(tree, ToastHost)).toBe(1);
  });

  it('deja pasar el contenido de la página', () => {
    const tree = RootLayout({ children: <p>contenido</p> });

    expect(countElements(tree, 'p')).toBe(1);
  });
});
