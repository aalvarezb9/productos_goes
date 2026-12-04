'use client';

import { useState, type JSX } from 'react';
import Link from 'next/link';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import { listProducts, type Product } from '@/api/products';
import { Can } from '@/components/Can';
import { DeleteProductModal } from '@/components/DeleteProductModal';
import { ProductFormModal } from '@/components/ProductFormModal';
import { useRemoteData } from '@/hooks/useRemoteData';

/** Lo que se muestra en lugar de una celda en blanco. */
const EMPTY_CELL = '—';

/** Qué muestra la modal: un producto nuevo (sin `product`) o la edición de uno. */
interface FormTarget {
  product?: Product;
}

/**
 * Listado de productos. Carga el catálogo completo y muestra los estados de
 * carga, error (con "Reintentar") y vacío. La categoría y la subcategoría se
 * muestran como código porque no tienen nombre; las fechas, tal como las
 * devuelve la API. "Ver" lo puede hacer cualquier rol; "Nuevo producto",
 * "Editar" y "Eliminar" van dentro de `<Can>`. Crear y editar abren una modal con
 * el formulario y eliminar abre una confirmación, todo en esta misma página; al
 * terminar bien, el listado se vuelve a pedir.
 */
export function ProductsTable(): JSX.Element {
  const { state, reload } = useRemoteData(listProducts);
  const [form, setForm] = useState<FormTarget | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  return (
    <>
      <Can action="create">
        <div className="d-flex justify-content-end mb-3">
          <Button onClick={() => setForm({})}>Nuevo producto</Button>
        </div>
      </Can>

      {state.status === 'loading' && (
        <p className="text-muted">Cargando productos…</p>
      )}

      {state.status === 'error' && (
        <Alert
          variant="danger"
          className="d-flex align-items-center justify-content-between"
        >
          <span>No se pudieron cargar los productos</span>
          <Button variant="outline-danger" size="sm" onClick={reload}>
            Reintentar
          </Button>
        </Alert>
      )}

      {state.status === 'ready' && state.data.length === 0 && (
        <Alert variant="info">El catálogo está vacío</Alert>
      )}

      {state.status === 'ready' && state.data.length > 0 && (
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
                <td className="text-nowrap">
                  <Link
                    href={`/products/${product.id}`}
                    className="btn btn-sm btn-outline-primary"
                    aria-label={`Ver producto ${product.upcCode}`}
                  >
                    Ver
                  </Link>
                  <Can action="edit">
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      className="ms-2"
                      aria-label={`Editar producto ${product.upcCode}`}
                      onClick={() => setForm({ product })}
                    >
                      Editar
                    </Button>
                  </Can>
                  <Can action="delete">
                    <Button
                      size="sm"
                      variant="outline-danger"
                      className="ms-2"
                      aria-label={`Eliminar producto ${product.upcCode}`}
                      onClick={() => setDeleting(product)}
                    >
                      Eliminar
                    </Button>
                  </Can>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {form && (
        <ProductFormModal
          product={form.product}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}

      {deleting && (
        <DeleteProductModal
          product={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            reload();
          }}
        />
      )}
    </>
  );
}
