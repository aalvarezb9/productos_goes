import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthProvider } from '@/components/AuthProvider';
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

/** El primer elemento de ese tipo en el árbol, o `null`. */
function findElement(
  node: ReactNode,
  type: unknown,
): ReactElement<{ children?: ReactNode }> | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = findElement(child, type);
      if (found) {
        return found;
      }
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) {
    return null;
  }
  return node.type === type ? node : findElement(node.props.children, type);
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

  it('envuelve la aplicación en un único AuthProvider, para que toda pantalla vea la sesión', () => {
    const tree = RootLayout({ children: <p>contenido</p> });

    expect(countElements(tree, AuthProvider)).toBe(1);
  });

  it('el contenido de la página queda dentro del AuthProvider', () => {
    const tree = RootLayout({ children: <p>contenido</p> });
    const provider = findElement(tree, AuthProvider);

    expect(provider).not.toBeNull();
    expect(countElements(provider?.props.children, 'p')).toBe(1);
  });

  it('deja pasar el contenido de la página', () => {
    const tree = RootLayout({ children: <p>contenido</p> });

    expect(countElements(tree, 'p')).toBe(1);
  });
});
