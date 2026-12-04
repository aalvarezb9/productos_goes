import 'bootstrap/dist/css/bootstrap.min.css';
import type { Metadata } from 'next';
import type { JSX, ReactNode } from 'react';
import { GlobalSpinner } from '@/components/GlobalSpinner';
import { ToastHost } from '@/components/ToastHost';

export const metadata: Metadata = {
  title: 'Catálogo de Productos UPC',
  description: 'Administración del catálogo de productos',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  return (
    <html lang="es">
      <body>
        {children}
        <GlobalSpinner />
        <ToastHost />
      </body>
    </html>
  );
}
