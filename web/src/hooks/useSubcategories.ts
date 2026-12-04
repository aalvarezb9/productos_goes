'use client';

import { useEffect, useRef, useState } from 'react';
import { listSubcategories, type Subcategory } from '@/api/catalog';

export type SubcategoriesStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Las subcategorías de la categoría elegida. Las ya pedidas se guardan en un
 * `Map<categoryCode, Subcategory[]>`: volver a una categoría no repite el pedido
 * (cada una se consulta una sola vez). Las opciones salen de la categoría
 * actual, así que una respuesta tardía de otra categoría llena su entrada del
 * `Map` pero nunca pisa las de la actual.
 */
export function useSubcategories(categoryCode: string): {
  options: readonly Subcategory[];
  status: SubcategoriesStatus;
} {
  const [cache, setCache] = useState<
    ReadonlyMap<string, readonly Subcategory[]>
  >(() => new Map());
  const [failedCode, setFailedCode] = useState<string | null>(null);
  // Las categorías con un pedido en curso, para no repetirlo.
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (!categoryCode || cache.has(categoryCode)) {
      return;
    }
    if (requested.current.has(categoryCode)) {
      return;
    }
    requested.current.add(categoryCode);
    void listSubcategories(categoryCode).then(
      (subcategories) => {
        setCache((previous) =>
          new Map(previous).set(categoryCode, subcategories),
        );
      },
      () => {
        // El cliente ya mostró el toast. Se permite volver a intentarlo.
        requested.current.delete(categoryCode);
        setFailedCode(categoryCode);
      },
    );
  }, [categoryCode, cache]);

  if (!categoryCode) {
    return { options: [], status: 'idle' };
  }
  const cached = cache.get(categoryCode);
  if (cached) {
    return { options: cached, status: 'ready' };
  }
  return {
    options: [],
    status: failedCode === categoryCode ? 'error' : 'loading',
  };
}
