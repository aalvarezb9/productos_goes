'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import { listProducts } from '@/api/products';
import { useRemoteData } from '@/hooks/useRemoteData';

/** Lo que se muestra en lugar de una celda en blanco. */
const EMPTY_CELL = '—';

/**
 * Listado de productos. Carga el catálogo completo y muestra los estados de
 * carga, error (con "Reintentar") y vacío. La categoría y la subcategoría se
 * muestran como código porque no tienen nombre; las fechas, tal como las
 * devuelve la API. La columna "Acciones" solo lleva "Ver", que puede hacer
 * cualquier rol.
 */
export function ProductsTable(): JSX.Element {
  const { state, reload } = useRemoteData(listProducts);

  if (state.status === 'loading') {
    return <p className="text-muted">Cargando productos…</p>;
  }

  if (state.status === 'error') {
    return (
      <Alert
        variant="danger"
        className="d-flex align-items-center justify-content-between"
      >
        <span>No se pudieron cargar los productos</span>
        <Button variant="outline-danger" size="sm" onClick={reload}>
          Reintentar
        </Button>
      </Alert>
    );
  }

  if (state.data.length === 0) {
    return <Alert variant="info">El catálogo está vacío</Alert>;
  }

  return (
    <Table striped hover responsive size="sm" className="align-middle">
      <caption className="visually-hidden">Productos del catálogo</caption>
      <thead>
        <tr>
          <th>Descripción</th>
          <th>UPC</th>
          <th>Categoría</th>
          <th>Subcategoría</th>
          <th>Fecha de alta</th>
          <th>Última modificación</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {state.data.map((product) => (
          <tr key={product.id}>
            <td>{product.upcDescription ?? EMPTY_CELL}</td>
            <td className="font-monospace">{product.upcCode}</td>
            <td>{product.categoryCode}</td>
            <td>{product.subCategoryCode}</td>
            <td className="text-nowrap">{product.dateAdded}</td>
            <td className="text-nowrap">{product.updatedDate}</td>
            <td>
              <Link
                href={`/products/${product.id}`}
                className="btn btn-sm btn-outline-primary"
                aria-label={`Ver producto ${product.upcCode}`}
              >
                Ver
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
