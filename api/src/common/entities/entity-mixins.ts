import { Column, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';
import { Auditable } from '../interfaces/auditable.interface';
import { Coded } from '../interfaces/coded.interface';
import { Identifiable } from '../interfaces/identifiable.interface';

/*
 * TypeScript solo permite herencia simple de clases, y una entidad puede
 * necesitar varios patrones a la vez (por ejemplo `id` y auditoría). Por eso
 * cada patrón común es un mixin que se compone sobre `RootEntity`:
 *
 *   class Product extends WithAudit(WithId(RootEntity)) {}
 *
 * Cada interfaz (`Identifiable`, `Coded`, `Auditable`) es el contrato, y su
 * mixin declara las columnas una sola vez.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- TypeScript exige `any[]` en el constructor de un mixin */
export type AbstractConstructor<T = object> = abstract new (
  ...args: any[]
) => T;
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Raíz común de las entidades que usan mixins. */
export abstract class RootEntity {}

const CODE_LENGTH = 50;
const USER_LENGTH = 100;

/** Agrega la llave primaria numérica generada `id`. */
export function WithId<TBase extends AbstractConstructor>(
  Base: TBase,
): TBase & AbstractConstructor<Identifiable> {
  abstract class IdentifiableEntity extends Base implements Identifiable {
    @PrimaryGeneratedColumn()
    id!: number;
  }
  return IdentifiableEntity;
}

export interface WithCodeOptions {
  /** `true` cuando el código es la llave primaria (categorías). */
  primary?: boolean;
}

/** Agrega el código de negocio `code`. */
export function WithCode<TBase extends AbstractConstructor>(
  Base: TBase,
  options: WithCodeOptions = {},
): TBase & AbstractConstructor<Coded> {
  const columnType = { type: 'varchar', length: CODE_LENGTH } as const;

  abstract class CodedEntity extends Base implements Coded {
    @(options.primary ? PrimaryColumn(columnType) : Column(columnType))
    code!: string;
  }
  return CodedEntity;
}

/** Agrega la auditoría de origen: fechas en `timestamptz` y usuarios. */
export function WithAudit<TBase extends AbstractConstructor>(
  Base: TBase,
): TBase & AbstractConstructor<Auditable> {
  abstract class AuditableEntity extends Base implements Auditable {
    @Column({ name: 'date_added', type: 'timestamptz' })
    dateAdded!: Date;

    @Column({ name: 'updated_date', type: 'timestamptz' })
    updatedDate!: Date;

    @Column({ name: 'added_by', type: 'varchar', length: USER_LENGTH })
    addedBy!: string;

    @Column({ name: 'modified_by', type: 'varchar', length: USER_LENGTH })
    modifiedBy!: string;
  }
  return AuditableEntity;
}
