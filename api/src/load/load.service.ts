import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In, ObjectLiteral } from 'typeorm';
import { Category } from '../database/entities/category.entity';
import { LoadReject } from '../database/entities/load-reject.entity';
import { Product } from '../database/entities/product.entity';
import { Subcategory } from '../database/entities/subcategory.entity';
import { User } from '../database/entities/user.entity';
import { classifyCsv } from './csv/classify-csv';
import { DEFAULT_USERS, SeedUser } from './default-users';
import { LoadedRow, RejectedRow } from './interfaces/classified-row.interface';
import { LoadCounts, LoadSummary } from './interfaces/load-summary.interface';

/** Filas por INSERT: 8 columnas por producto quedan lejos del límite de parámetros. */
const BATCH_SIZE = 500;

export interface LoadOptions {
  /** Usuarios a crear; por defecto `admin` y `manager`. */
  users?: readonly SeedUser[];
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

function isLoaded(row: { kind: string }): row is LoadedRow {
  return row.kind !== 'rejected';
}

function isRejected(row: { kind: string }): row is RejectedRow {
  return row.kind === 'rejected';
}

function subcategoryKey(categoryCode: string, code: string): string {
  return `${categoryCode}|${code}`;
}

/**
 * Carga inicial del catálogo. Es idempotente por la clave única de cada tabla:
 * un registro que ya existe se ignora (`ON CONFLICT DO NOTHING`) y nunca se
 * pisa, de modo que repetir la carga no deshace ediciones hechas desde la API.
 * Todo ocurre en una sola transacción: si algo falla, no queda nada a medias.
 */
@Injectable()
export class LoadService {
  constructor(private readonly dataSource: DataSource) {}

  async load(csvText: string, options: LoadOptions = {}): Promise<LoadSummary> {
    const rows = classifyCsv(csvText);
    const loaded = rows.filter(isLoaded);
    const rejected = rows.filter(isRejected);
    const users = options.users ?? DEFAULT_USERS;

    return this.dataSource.transaction(async (manager) => {
      const categories = await this.insertCategories(manager, loaded);
      const { counts: subcategories, ids } = await this.insertSubcategories(
        manager,
        loaded,
      );
      const products = await this.insertProducts(manager, loaded, ids);
      const rejects = await this.insertRejects(manager, rejected);
      const created = await this.insertUsers(manager, users);

      return {
        totalRows: rows.length,
        categories,
        subcategories,
        products,
        rejects,
        users: created,
        normalized: loaded.flatMap((row) =>
          row.kind === 'normalized'
            ? [{ line: row.line, changes: row.changes }]
            : [],
        ),
        rejected: rejected.map(({ line, reason, rawLine }) => ({
          line,
          reason,
          rawLine,
        })),
      };
    });
  }

  /**
   * Inserta por lotes ignorando los conflictos de clave única y devuelve cuántas
   * filas se crearon; las demás ya existían.
   */
  private async insertIgnoringConflicts<T extends ObjectLiteral>(
    manager: EntityManager,
    entity: new () => T,
    values: readonly object[],
    returning: string,
  ): Promise<LoadCounts> {
    let created = 0;
    for (const batch of chunk(values, BATCH_SIZE)) {
      const result = await manager
        .createQueryBuilder()
        .insert()
        .into(entity)
        .values(batch)
        .orIgnore()
        .returning(returning)
        .execute();
      created += (result.raw as unknown[]).length;
    }
    return { created, existing: values.length - created };
  }

  private insertCategories(
    manager: EntityManager,
    loaded: LoadedRow[],
  ): Promise<LoadCounts> {
    const codes = new Set(loaded.map((r) => r.product.categoryCode));
    const values = [...codes].map((code) => ({ code, name: null }));
    return this.insertIgnoringConflicts(manager, Category, values, 'code');
  }

  /** Crea las subcategorías y devuelve el `id` de cada una, existente o nueva. */
  private async insertSubcategories(
    manager: EntityManager,
    loaded: LoadedRow[],
  ): Promise<{ counts: LoadCounts; ids: Map<string, number> }> {
    const unique = new Map<string, { categoryCode: string; code: string }>();
    for (const { product } of loaded) {
      unique.set(
        subcategoryKey(product.categoryCode, product.subCategoryCode),
        {
          categoryCode: product.categoryCode,
          code: product.subCategoryCode,
        },
      );
    }

    const counts = await this.insertIgnoringConflicts(
      manager,
      Subcategory,
      [...unique.values()],
      'id',
    );

    const categoryCodes = [
      ...new Set([...unique.values()].map((s) => s.categoryCode)),
    ];
    const stored = await manager.find(Subcategory, {
      where: { categoryCode: In(categoryCodes) },
    });
    const ids = new Map(
      stored.map((s) => [subcategoryKey(s.categoryCode, s.code), s.id]),
    );
    return { counts, ids };
  }

  private insertProducts(
    manager: EntityManager,
    loaded: LoadedRow[],
    subcategoryIds: Map<string, number>,
  ): Promise<LoadCounts> {
    const values = loaded.map(({ product }) => ({
      upcCode: product.upcCode,
      upcDescription: product.upcDescription,
      subcategoryId: subcategoryIds.get(
        subcategoryKey(product.categoryCode, product.subCategoryCode),
      ),
      dateAdded: product.dateAdded,
      updatedDate: product.updatedDate,
      addedBy: product.addedBy,
      modifiedBy: product.modifiedBy,
    }));
    return this.insertIgnoringConflicts(manager, Product, values, 'id');
  }

  private insertRejects(
    manager: EntityManager,
    rejected: RejectedRow[],
  ): Promise<LoadCounts> {
    const values = rejected.map(({ line, rawLine, reason }) => ({
      rowNumber: line,
      rawLine,
      reason,
    }));
    return this.insertIgnoringConflicts(manager, LoadReject, values, 'id');
  }

  private insertUsers(
    manager: EntityManager,
    users: readonly SeedUser[],
  ): Promise<LoadCounts> {
    return this.insertIgnoringConflicts(manager, User, users, 'id');
  }
}
