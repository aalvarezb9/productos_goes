'use client';

import type { JSX } from 'react';
import Modal from 'react-bootstrap/Modal';
import type { Product } from '@/api/products';
import { ProductForm } from '@/components/ProductForm';

/**
 * Ventana con el formulario de crear (sin `product`) o de editar (con
 * `product`). Quien la usa decide cuándo montarla: al montarse carga el
 * catálogo y el listado de UPC, y al desmontarse el formulario empieza de cero.
 * No se cierra al pulsar fuera, para no perder lo escrito por un clic perdido.
 * `onSaved` avisa de que se guardó; cerrar y recargar es cosa de quien la usa.
 */
export function ProductFormModal({
  product,
  onClose,
  onSaved,
}: {
  product?: Product;
  onClose: () => void;
  onSaved: () => void;
}): JSX.Element {
  return (
    <Modal
      show
      onHide={onClose}
      backdrop="static"
      animation={false}
      aria-labelledby="product-form-title"
    >
      <Modal.Header closeButton closeLabel="Cerrar">
        <Modal.Title id="product-form-title" as="h2" className="h5">
          {product ? 'Editar producto' : 'Nuevo producto'}
        </Modal.Title>
      </Modal.Header>
      <ProductForm product={product} onSaved={onSaved} onCancel={onClose} />
    </Modal>
  );
}
