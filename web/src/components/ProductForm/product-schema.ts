import { z } from 'zod';

/** Lo que el usuario ve y edita: todos los campos son texto. */
export interface ProductFormValues {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  addedBy: string;
  updatedDate: string;
  modifiedBy: string;
}

export const DATE_FORMAT_MESSAGE =
  'La fecha debe estar en formato UTC ISO 8601 (AAAA-MM-DDTHH:mm:ssZ)';

const UTC_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** UTC ISO 8601 sin milisegundos y que exista en el calendario (el 30 de febrero no). */
function isValidUtcDate(text: string): boolean {
  if (!UTC_ISO.test(text)) {
    return false;
  }
  const date = new Date(text);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().replace('.000Z', 'Z') === text
  );
}

/** La fecha y hora actuales en UTC ISO 8601, sin milisegundos. */
export function nowUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function user(label: string): z.ZodString {
  return z
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(100, `${label} no puede pasar de 100 caracteres`);
}

/**
 * Las reglas del formulario, las mismas que impone la API. `existingUpcs` es el
 * `Set` con los UPC del catálogo: comprobar un duplicado es `set.has(...)`, O(1),
 * y no recorre el listado en cada pulsación. Al editar, `ownUpc` es el del propio
 * producto, que no cuenta como duplicado. La API sigue siendo la autoridad (409).
 */
export function buildProductSchema(
  existingUpcs: ReadonlySet<string>,
  ownUpc?: string,
): z.ZodType<ProductFormValues, ProductFormValues> {
  return z.object({
    upcCode: z
      .string()
      .trim()
      .min(1, 'El UPC es obligatorio')
      .regex(/^\d{12}$/, 'El UPC debe tener 12 dígitos numéricos')
      .refine((upc) => upc === ownUpc || !existingUpcs.has(upc), {
        error: (issue) => `El upcCode ${String(issue.input)} ya existe`,
      }),
    upcDescription: z
      .string()
      .trim()
      .max(255, 'La descripción no puede pasar de 255 caracteres'),
    categoryCode: z.string().min(1, 'La categoría es obligatoria'),
    subCategoryCode: z.string().min(1, 'La subcategoría es obligatoria'),
    dateAdded: z.string().trim().refine(isValidUtcDate, DATE_FORMAT_MESSAGE),
    addedBy: user('Agregado por'),
    updatedDate: z.string().trim().refine(isValidUtcDate, DATE_FORMAT_MESSAGE),
    modifiedBy: user('Modificado por'),
  });
}
