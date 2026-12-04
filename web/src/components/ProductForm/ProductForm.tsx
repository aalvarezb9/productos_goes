'use client';

import { useMemo, useState, type JSX } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import { listCategories } from '@/api/catalog';
import { ApiError } from '@/api/errors';
import {
  createProduct,
  listProducts,
  updateProduct,
  type Product,
  type ProductInput,
} from '@/api/products';
import { useAuth } from '@/hooks/useAuth';
import { useRemoteData } from '@/hooks/useRemoteData';
import { useSubcategories } from '@/hooks/useSubcategories';
import { notify } from '@/notifications/notification-store';
import {
  buildProductSchema,
  nowUtc,
  type ProductFormValues,
} from './product-schema';

const NO_UPCS: ReadonlySet<string> = new Set();

function buildDefaults(
  product: Product | undefined,
  username: string,
): ProductFormValues {
  const now = nowUtc();
  return {
    upcCode: product?.upcCode ?? '',
    upcDescription: product?.upcDescription ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
    // Al crear, las fechas y los usuarios son los de ahora y los de la sesión; al
    // editar, la alta se conserva y la modificación se actualiza.
    dateAdded: product?.dateAdded ?? now,
    addedBy: product?.addedBy ?? username,
    updatedDate: now,
    modifiedBy: username,
  };
}

function toInput(values: ProductFormValues): ProductInput {
  return {
    ...values,
    upcDescription: values.upcDescription === '' ? null : values.upcDescription,
  };
}

/** Atributos de accesibilidad de un campo con su mensaje de error. */
function a11y(
  id: string,
  error: string | undefined,
): { isInvalid: boolean; 'aria-invalid'?: true; 'aria-describedby'?: string } {
  return {
    isInvalid: !!error,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
}

function FieldError({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}): JSX.Element | null {
  return message ? (
    <Form.Control.Feedback type="invalid" id={`${id}-error`}>
      {message}
    </Form.Control.Feedback>
  ) : null;
}

/**
 * Formulario de crear (sin `product`) y de editar (con `product`). Va dentro de
 * una modal: aporta el cuerpo y el pie. Las reglas son las de la API; el
 * duplicado de UPC se detecta con un `Set` antes de enviar; la subcategoría
 * depende de la categoría; y los campos de auditoría se envían tal como el
 * usuario los ve.
 */
export function ProductForm({
  product,
  onSaved,
  onCancel,
}: {
  product?: Product;
  onSaved: () => void;
  onCancel: () => void;
}): JSX.Element {
  const { session } = useAuth();
  const categories = useRemoteData(listCategories);
  const catalog = useRemoteData(listProducts);
  // Los UPC del catálogo en un Set: `has` es O(1) y se calcula una vez por carga.
  const existingUpcs = useMemo<ReadonlySet<string>>(
    () =>
      catalog.state.status === 'ready'
        ? new Set(catalog.state.data.map((p) => p.upcCode))
        : NO_UPCS,
    [catalog.state],
  );
  const [defaults] = useState(() =>
    buildDefaults(product, session?.username ?? ''),
  );
  const resolver = useMemo(
    () => zodResolver(buildProductSchema(existingUpcs, product?.upcCode)),
    [existingUpcs, product?.upcCode],
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({ resolver, defaultValues: defaults });

  const categoryCode = useWatch({ control, name: 'categoryCode' });
  const subcategories = useSubcategories(categoryCode);

  const onValid = async (values: ProductFormValues): Promise<void> => {
    try {
      if (product) {
        await updateProduct(product.id, toInput(values));
      } else {
        await createProduct(toInput(values));
      }
      notify.success(product ? 'Producto actualizado' : 'Producto creado');
      onSaved();
    } catch (error) {
      // El cliente ya mostró el toast; cualquier otro error es inesperado.
      if (!(error instanceof ApiError)) {
        throw error;
      }
      if (error.status === 409) {
        setError('upcCode', { type: 'server', message: error.message });
      }
    }
  };

  const onInvalid = (): void => {
    notify.error('Revisa los campos marcados');
  };

  const categoryOptions =
    categories.state.status === 'ready' ? categories.state.data : [];

  return (
    <Form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)}
    >
      <Modal.Body>
        <Form.Group className="mb-3" controlId="product-upc">
          <Form.Label>UPC</Form.Label>
          <Form.Control
            type="text"
            inputMode="numeric"
            {...a11y('product-upc', errors.upcCode?.message)}
            {...register('upcCode')}
          />
          <FieldError id="product-upc" message={errors.upcCode?.message} />
        </Form.Group>

        <Form.Group className="mb-3" controlId="product-description">
          <Form.Label>Descripción</Form.Label>
          <Form.Control
            type="text"
            {...a11y('product-description', errors.upcDescription?.message)}
            {...register('upcDescription')}
          />
          <FieldError
            id="product-description"
            message={errors.upcDescription?.message}
          />
        </Form.Group>

        <div className="row">
          <Form.Group className="col-md-6 mb-3" controlId="product-category">
            <Form.Label>Categoría</Form.Label>
            <Controller
              name="categoryCode"
              control={control}
              render={({ field }) => (
                <Form.Select
                  {...field}
                  {...a11y('product-category', errors.categoryCode?.message)}
                  onChange={(event) => {
                    field.onChange(event);
                    // Una subcategoría de la categoría anterior ya no es válida.
                    setValue('subCategoryCode', '');
                  }}
                >
                  <option value="">Selecciona una categoría</option>
                  {categoryOptions.map((category) => (
                    <option key={category.code} value={category.code}>
                      {category.code}
                    </option>
                  ))}
                </Form.Select>
              )}
            />
            <FieldError
              id="product-category"
              message={errors.categoryCode?.message}
            />
          </Form.Group>

          <Form.Group className="col-md-6 mb-3" controlId="product-subcategory">
            <Form.Label>Subcategoría</Form.Label>
            <Controller
              name="subCategoryCode"
              control={control}
              render={({ field }) => (
                <Form.Select
                  {...field}
                  disabled={!categoryCode}
                  {...a11y(
                    'product-subcategory',
                    errors.subCategoryCode?.message,
                  )}
                >
                  <option value="">Selecciona una subcategoría</option>
                  {subcategories.options.map((subcategory) => (
                    <option key={subcategory.code} value={subcategory.code}>
                      {subcategory.code}
                    </option>
                  ))}
                </Form.Select>
              )}
            />
            {subcategories.status === 'ready' &&
              subcategories.options.length === 0 && (
                <Form.Text className="text-muted">
                  Esta categoría no tiene subcategorías
                </Form.Text>
              )}
            {subcategories.status === 'error' && (
              <Form.Text className="text-danger">
                No se pudieron cargar las subcategorías
              </Form.Text>
            )}
            <FieldError
              id="product-subcategory"
              message={errors.subCategoryCode?.message}
            />
          </Form.Group>
        </div>

        <div className="row">
          <Form.Group className="col-md-6 mb-3" controlId="product-date-added">
            <Form.Label>Fecha de alta</Form.Label>
            <Form.Control
              type="text"
              {...a11y('product-date-added', errors.dateAdded?.message)}
              {...register('dateAdded')}
            />
            <FieldError
              id="product-date-added"
              message={errors.dateAdded?.message}
            />
          </Form.Group>

          <Form.Group className="col-md-6 mb-3" controlId="product-added-by">
            <Form.Label>Agregado por</Form.Label>
            <Form.Control
              type="text"
              {...a11y('product-added-by', errors.addedBy?.message)}
              {...register('addedBy')}
            />
            <FieldError
              id="product-added-by"
              message={errors.addedBy?.message}
            />
          </Form.Group>
        </div>

        <div className="row">
          <Form.Group
            className="col-md-6 mb-0"
            controlId="product-updated-date"
          >
            <Form.Label>Fecha de modificación</Form.Label>
            <Form.Control
              type="text"
              {...a11y('product-updated-date', errors.updatedDate?.message)}
              {...register('updatedDate')}
            />
            <FieldError
              id="product-updated-date"
              message={errors.updatedDate?.message}
            />
          </Form.Group>

          <Form.Group className="col-md-6 mb-0" controlId="product-modified-by">
            <Form.Label>Modificado por</Form.Label>
            <Form.Control
              type="text"
              {...a11y('product-modified-by', errors.modifiedBy?.message)}
              {...register('modifiedBy')}
            />
            <FieldError
              id="product-modified-by"
              message={errors.modifiedBy?.message}
            />
          </Form.Group>
        </div>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Guardar
        </Button>
      </Modal.Footer>
    </Form>
  );
}
