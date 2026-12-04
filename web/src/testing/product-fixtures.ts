import type { Category, Subcategory } from '@/api/catalog';
import type { Product } from '@/api/products';

/** Un producto con la forma que devuelve la API, con valores de ejemplo que se pueden sobrescribir. */
export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    upcCode: '795106933306',
    upcDescription: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
    categoryCode: 'BEB',
    subCategoryCode: 'BEB-ENE',
    dateAdded: '2026-01-15T14:30:00Z',
    updatedDate: '2026-01-16T10:00:00Z',
    addedBy: 'dhernandez',
    modifiedBy: 'kmartinez',
    ...overrides,
  };
}

/** Tres productos distintos: con descripción, sin descripción y con un UPC de ceros a la izquierda. */
export function makeProducts(): Product[] {
  return [
    makeProduct(),
    makeProduct({
      id: 2,
      upcCode: '010433218194',
      upcDescription: null,
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-YOG',
      dateAdded: '2026-02-03T08:00:00Z',
      updatedDate: '2026-02-04T09:15:00Z',
      addedBy: 'mrivera',
      modifiedBy: 'jlopez',
    }),
    makeProduct({
      id: 3,
      upcCode: '000000000007',
      upcDescription: 'Leche Entera 1L',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
      dateAdded: '2026-03-15T10:00:00Z',
      updatedDate: '2026-03-15T10:00:00Z',
      addedBy: 'admin',
      modifiedBy: 'admin',
    }),
  ];
}

export function makeCategories(): Category[] {
  return [
    { code: 'BEB', name: null },
    { code: 'LAC', name: null },
    { code: 'SNK', name: null },
  ];
}

/** Subcategorías por categoría: BEB y LAC tienen dos, SNK ninguna. */
export function makeSubcategories(): Record<string, Subcategory[]> {
  return {
    BEB: [
      { code: 'BEB-ENE', categoryCode: 'BEB' },
      { code: 'BEB-JUG', categoryCode: 'BEB' },
    ],
    LAC: [
      { code: 'LAC-LEC', categoryCode: 'LAC' },
      { code: 'LAC-YOG', categoryCode: 'LAC' },
    ],
    SNK: [],
  };
}
