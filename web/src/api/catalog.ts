import { request } from './client';

/** Categoría tal como la expone la API. `name` es siempre `null`: el CSV no la trae. */
export interface Category {
  code: string;
  name: string | null;
}

export interface Subcategory {
  code: string;
  /** Categoría a la que pertenece. */
  categoryCode: string;
}

/** `GET /categories`. */
export function listCategories(): Promise<Category[]> {
  return request<Category[]>('/categories');
}

/** `GET /categories/:categoryCode/subcategories`. El código se codifica en la ruta. */
export function listSubcategories(
  categoryCode: string,
): Promise<Subcategory[]> {
  return request<Subcategory[]>(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
  );
}
