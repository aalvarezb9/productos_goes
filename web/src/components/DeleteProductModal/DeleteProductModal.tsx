'use client';

import { useState, type JSX } from 'react';
import Button from 'react-bootstrap/Button';
import Modal from 'react-bootstrap/Modal';
import { ApiError } from '@/api/errors';
import { deleteProduct, type Product } from '@/api/products';
import { notify } from '@/notifications/notification-store';

/**
 * Confirmación para eliminar un producto. Cancelar, la equis y Escape cierran
 * sin enviar nada; pulsar fuera no cierra. Al confirmar llama a
 * `GET /products/:id/delete`: si sale bien avisa con un toast y `onDeleted`; si
 * el producto ya no existía (otro usuario lo eliminó) el toast es el 404 de la
 * API y también se avisa con `onDeleted`, para que la pantalla se actualice; con
 * cualquier otro error la ventana sigue abierta para poder reintentar. Cerrarla
 * es cosa de quien la usa.
 */
export function DeleteProductModal({
  product,
  onClose,
  onDeleted,
}: {
  product: Product;
  onClose: () => void;
  onDeleted: () => void;
}): JSX.Element {
  const [deleting, setDeleting] = useState(false);

  const confirm = async (): Promise<void> => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      notify.success('Producto eliminado');
      onDeleted();
    } catch (error) {
      // El cliente ya mostró el toast; cualquier otro error es inesperado.
      if (!(error instanceof ApiError)) {
        throw error;
      }
      if (error.status === 404) {
        onDeleted();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      show
      onHide={onClose}
      backdrop="static"
      animation={false}
      aria-labelledby="delete-product-title"
    >
      <Modal.Header closeButton closeLabel="Cerrar">
        <Modal.Title id="delete-product-title" as="h2" className="h5">
          Eliminar producto
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {`¿Eliminar el producto ${product.upcCode}? Esta acción no se puede deshacer.`}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          disabled={deleting}
          onClick={() => void confirm()}
        >
          Eliminar
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
