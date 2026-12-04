import { getMetadataArgsStorage } from 'typeorm';
import { ColumnMetadataArgs } from 'typeorm/metadata-args/ColumnMetadataArgs';
import { MetadataArgsStorage } from 'typeorm/metadata-args/MetadataArgsStorage';
import { Auditable } from '../interfaces/auditable.interface';
import { Coded } from '../interfaces/coded.interface';
import { Identifiable } from '../interfaces/identifiable.interface';
import { RootEntity, WithAudit, WithCode, WithId } from './entity-mixins';

/** Clases del árbol de herencia de una entidad, de la hija a la raíz. */
function inheritanceTree(target: object): object[] {
  const tree: object[] = [];
  let current: object | null = target;
  while (current !== null && current !== Function.prototype) {
    tree.push(current);
    current = Object.getPrototypeOf(current) as object | null;
  }
  return tree;
}

type Targets = Parameters<MetadataArgsStorage['filterColumns']>[0];

function columnsOf(target: object): ColumnMetadataArgs[] {
  return getMetadataArgsStorage().filterColumns(
    inheritanceTree(target) as Targets,
  );
}

function generationOf(target: object, property: string): string | undefined {
  const tree = inheritanceTree(target);
  return getMetadataArgsStorage().generations.find(
    (g) => g.propertyName === property && tree.includes(g.target as object),
  )?.strategy;
}

function columnNamed(target: object, property: string): ColumnMetadataArgs {
  const column = columnsOf(target).find((c) => c.propertyName === property);
  if (!column) {
    throw new Error(`No existe la columna ${property}`);
  }
  return column;
}

class OnlyId extends WithId(RootEntity) {}
class OnlyCode extends WithCode(RootEntity) {}
class PrimaryCode extends WithCode(RootEntity, { primary: true }) {}
class Audited extends WithAudit(RootEntity) {}
class IdAndCode extends WithCode(WithId(RootEntity)) {}
class IdAndAudit extends WithAudit(WithId(RootEntity)) {}

describe('mixins de entidades base', () => {
  describe('WithId', () => {
    it('agrega una llave primaria numérica generada', () => {
      const id = columnNamed(OnlyId, 'id');
      expect(id.mode).toBe('regular');
      expect(id.options.primary).toBe(true);
      expect(generationOf(OnlyId, 'id')).toBe('increment');
    });
  });

  describe('WithCode', () => {
    it('agrega el código como texto que no es llave primaria', () => {
      const code = columnNamed(OnlyCode, 'code');
      expect(code.options.type).toBe('varchar');
      expect(code.options.length).toBe(50);
      expect(code.options.primary).toBeFalsy();
    });

    it('con { primary: true } el código es la llave primaria', () => {
      expect(columnNamed(PrimaryCode, 'code').options.primary).toBe(true);
    });
  });

  describe('WithAudit', () => {
    it('agrega las cuatro columnas de auditoría con su nombre en la base', () => {
      const columns = columnsOf(Audited);
      const byProperty = Object.fromEntries(
        columns.map((c) => [c.propertyName, c.options]),
      );
      expect(Object.keys(byProperty).sort()).toEqual([
        'addedBy',
        'dateAdded',
        'modifiedBy',
        'updatedDate',
      ]);
      expect(byProperty.dateAdded).toMatchObject({
        name: 'date_added',
        type: 'timestamptz',
      });
      expect(byProperty.updatedDate).toMatchObject({
        name: 'updated_date',
        type: 'timestamptz',
      });
      expect(byProperty.addedBy).toMatchObject({ name: 'added_by' });
      expect(byProperty.modifiedBy).toMatchObject({ name: 'modified_by' });
    });
  });

  describe('composición', () => {
    it('id + code declara cada columna una sola vez', () => {
      const names = columnsOf(IdAndCode).map((c) => c.propertyName);
      expect(names.sort()).toEqual(['code', 'id']);
    });

    it('id + auditoría reúne los cinco campos sin duplicados', () => {
      const names = columnsOf(IdAndAudit).map((c) => c.propertyName);
      expect(names.sort()).toEqual([
        'addedBy',
        'dateAdded',
        'id',
        'modifiedBy',
        'updatedDate',
      ]);
    });

    it('las instancias cumplen las interfaces base', () => {
      const entity = new IdAndAudit();
      const identifiable: Identifiable = entity;
      const auditable: Auditable = entity;
      const coded: Coded = new IdAndCode();
      expect(identifiable).toBe(entity);
      expect(auditable).toBe(entity);
      expect(coded).toBeDefined();
    });

    it('una entidad no expone campos de mixins que no usa', () => {
      const entity = new OnlyId();
      // @ts-expect-error OnlyId no tiene código
      const { code } = entity;
      expect(code).toBeUndefined();
    });
  });
});
