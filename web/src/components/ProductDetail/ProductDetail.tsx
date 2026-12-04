'use client';

import { useCallback, useState, type JSX } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { getProduct, type Product } from '@/api/products';
import { Can } from '@/components/Can';
import { DeleteProductModal } from '@/components/DeleteProductModal';
import { ProductFormModal } from '@/components/ProductFormModal';
import { useRemoteData } from '@/hooks/useRemoteData';
import { ROUTES } from '@/routes';

/** Lo que se muestra en lugar de un dato en blanco. */
const EMPTY_VALUE = '—';

function BackToList(): JSX.Element {
  return (
    <Link href={ROUTES.products} className="btn btn-outline-secondary">
      Volver al listado
    </Link>
  );
}

function fields(product: Product): Array<[label: string, value: string]> {
  return [
    ['Descripción', product.upcDescription ?? EMPTY_VALUE],
    ['UPC', product.upcCode],
    ['Categoría', product.categoryCode],
    ['Subcategoría', product.subCategoryCode],
    ['Fecha de alta', product.dateAdded],
    ['Agregado por', product.addedBy],
    ['Fecha de modificación', product.updatedDate],
    ['Modificado por', product.modifiedBy],
  ];
}

/**
 * Detalle de un producto. Carga `GET /products/:id` y muestra toda su
 * información. Con un id que no existe, el mensaje de la API ya salió en un
 * toast: aquí solo se explica y se ofrece volver al listado, sin enseñar datos.
 * "Editar" y "Eliminar" van dentro de `<Can>`: el primero abre la modal del
 * formulario y, al guardar, el detalle se vuelve a pedir; el segundo abre la
 * confirmación y, al eliminar, se vuelve al listado porque el producto ya no
 * existe. Quien lo use debe darle `key={id}` para que al cambiar de producto
 * vuelva a empezar desde "cargando".
 */
export function ProductDetail({ id }: { id: string }): JSX.Element {
  const router = useRouter();
  const load = useCallback(() => getProduct(id), [id]);
  const { state, reload } = useRemoteData(load);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (state.status === 'loading') {
    return <p className="text-muted">Cargando producto…</p>;
  }

  if (state.status === 'error') {
    return (
      <>
        <Alert variant="danger">No se pudo cargar el producto</Alert>
        <BackToList />
      </>
    );
  }

  return (
    <>
      <Card className="mb-3">
        <Card.Body>
          <dl className="row mb-0">
            {fields(state.data).map(([label, value]) => (
              <div key={label} className="row mb-2 mx-0 px-0">
                <dt className="col-sm-4">{label}</dt>
                <dd className="col-sm-8 mb-0">{value}</dd>
              </div>
            ))}
          </dl>
        </Card.Body>
      </Card>
      <div className="d-flex gap-2">
        <BackToList />
        <Can action="edit">
          <Button onClick={() => setEditing(true)}>Editar</Button>
        </Can>
        <Can action="delete">
          <Button variant="outline-danger" onClick={() => setDeleting(true)}>
            Eliminar
          </Button>
        </Can>
      </div>

      {editing && (
        <ProductFormModal
          product={state.data}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
        />
      )}

      {deleting && (
        <DeleteProductModal
          product={state.data}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            setDeleting(false);
            router.replace(ROUTES.products);
          }}
        />
      )}
    </>
  );
}
