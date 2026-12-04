import { request } from './client';

/** Producto tal como lo expone la API (`ProductDto`). */
export interface Product {
  id: number;
  /** 12 dígitos, con ceros a la izquierda si hacen falta. */
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  /** UTC ISO 8601 sin milisegundos, como lo devuelve la API. */
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** `GET /products`: el catálogo completo, sin paginar (ver "Supuestos y decisiones"). */
export function listProducts(): Promise<Product[]> {
  return request<Product[]>('/products');
}

/** `GET /products/:id`. El id se codifica: un valor raro no debe cambiar la ruta. */
export function getProduct(id: string): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(id)}`);
}

/**
 * Cuerpo para crear y editar un producto. El token de la sesión no se incluye:
 * el cliente HTTP lo añade en el campo `token`.
 */
export interface ProductInput {
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  addedBy: string;
  updatedDate: string;
  modifiedBy: string;
}

/** `POST /products`. */
export function createProduct(input: ProductInput): Promise<Product> {
  return request<Product>('/products', { method: 'POST', body: { ...input } });
}

/** `PUT /products/:id`: editar es un reemplazo completo, no una modificación parcial. */
export function updateProduct(
  id: number,
  input: ProductInput,
): Promise<Product> {
  return request<Product>(`/products/${id}`, {
    method: 'PUT',
    body: { ...input },
  });
}

/**
 * `GET /products/:id/delete`. El enunciado define el borrado como un `GET`, así
 * que no hay cuerpo y el token va en `Authorization` (lo hace el cliente HTTP).
 * Es un borrado físico: el producto desaparece y su UPC queda libre.
 */
export function deleteProduct(id: number): Promise<unknown> {
  return request<unknown>(`/products/${id}/delete`);
}
