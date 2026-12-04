import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { QueryFailedError } from 'typeorm';
import { Role } from '../auth/enums/role.enum';
import { UsersRepository } from '../auth/users.repository';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { Product } from '../database/entities/product.entity';
import { SaveProductDto } from './dto/save-product.dto';
import { ProductValues } from './interfaces/product-values.interface';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

const NOW = new Date('2026-12-04T15:00:00.000Z');
const admin: JwtPayload = { sub: 1, role: Role.ADMIN };

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    upcCode: '795106933306',
    upcDescription: 'Bebida Energizante',
    subcategoryId: 10,
    subcategory: { id: 10, code: 'BEB-ENE', categoryCode: 'BEB' },
    dateAdded: new Date('2025-11-26T17:03:38.000Z'),
    updatedDate: new Date('2025-11-30T17:03:38.000Z'),
    addedBy: 'dhernandez',
    modifiedBy: 'kmartinez',
    ...overrides,
  } as Product;
}

/** Cuerpo de crear o editar, ya transformado como lo hace el ValidationPipe. */
function body(fields: object = {}): SaveProductDto {
  return plainToInstance(SaveProductDto, {
    upcCode: '795106933306',
    categoryCode: 'BEB',
    subCategoryCode: 'BEB-ENE',
    ...fields,
  });
}

function uniqueViolation(): QueryFailedError {
  return new QueryFailedError(
    'insert',
    [],
    Object.assign(new Error('duplicate key'), { code: '23505' }),
  );
}

describe('ProductsService', () => {
  const findAll = jest.fn<Promise<Product[]>, []>();
  const findById = jest.fn<Promise<Product | null>, [number]>();
  const findSubcategoryId = jest.fn<Promise<number | null>, [string, string]>();
  const insert = jest.fn<Promise<number>, [ProductValues]>();
  const update = jest.fn<Promise<void>, [number, ProductValues]>();
  const deleteById = jest.fn<Promise<boolean>, [number]>();
  const findUsernameById = jest.fn<Promise<string | null>, [number]>();

  const service = new ProductsService(
    {
      findAll,
      findById,
      findSubcategoryId,
      insert,
      update,
      deleteById,
    } as unknown as ProductsRepository,
    { findUsernameById } as unknown as UsersRepository,
  );

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW);
    [
      findAll,
      findById,
      findSubcategoryId,
      insert,
      update,
      deleteById,
      findUsernameById,
    ].forEach((mock) => mock.mockReset());
    findSubcategoryId.mockResolvedValue(10);
    insert.mockResolvedValue(7);
    update.mockResolvedValue(undefined);
    deleteById.mockResolvedValue(true);
    findUsernameById.mockResolvedValue('admin@prueba.local');
    findById.mockResolvedValue(product({ id: 7 }));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('findAll', () => {
    it('devuelve cada producto con su clasificación y los campos del enunciado', async () => {
      findAll.mockResolvedValue([product()]);

      expect(await service.findAll()).toEqual([
        {
          id: 1,
          upcCode: '795106933306',
          upcDescription: 'Bebida Energizante',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-ENE',
          dateAdded: '2025-11-26T17:03:38Z',
          updatedDate: '2025-11-30T17:03:38Z',
          addedBy: 'dhernandez',
          modifiedBy: 'kmartinez',
        },
      ]);
    });

    it('las fechas salen en UTC ISO 8601 sin milisegundos', async () => {
      findAll.mockResolvedValue([
        product({ dateAdded: new Date('2026-01-15T14:30:00.987Z') }),
      ]);

      const [first] = await service.findAll();

      expect(first.dateAdded).toBe('2026-01-15T14:30:00Z');
    });

    it('el UPC sale con 12 dígitos aunque se guarde como número sin ceros iniciales', async () => {
      findAll.mockResolvedValue([product({ upcCode: '23456789012' })]);

      const [first] = await service.findAll();

      expect(first.upcCode).toBe('023456789012');
    });

    it('una descripción vacía sale como null', async () => {
      findAll.mockResolvedValue([product({ upcDescription: null })]);

      const [first] = await service.findAll();

      expect(first.upcDescription).toBeNull();
    });

    it('sin productos devuelve un arreglo vacío', async () => {
      findAll.mockResolvedValue([]);
      expect(await service.findAll()).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('devuelve el producto con el mismo formato que el listado', async () => {
      const result = await service.findOne(7);

      expect(findById).toHaveBeenCalledWith(7);
      expect(result).toMatchObject({
        id: 7,
        upcCode: '795106933306',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: '2025-11-26T17:03:38Z',
      });
    });

    it('si no existe responde 404 con un mensaje claro', async () => {
      findById.mockResolvedValue(null);

      const attempt = service.findOne(99);

      await expect(attempt).rejects.toThrow(NotFoundException);
      await expect(attempt).rejects.toThrow('El producto 99 no existe');
    });
  });

  describe('create', () => {
    it('guarda los valores recibidos, con la auditoría tal como llega', async () => {
      await service.create(
        body({
          upcDescription: 'Bebida',
          dateAdded: '2026-01-15T14:30:00Z',
          updatedDate: '2026-01-16T10:00:00Z',
          addedBy: 'mrivera',
          modifiedBy: 'jlopez',
          token: 'no-se-guarda',
        }),
        admin,
      );

      expect(insert).toHaveBeenCalledWith({
        upcCode: '795106933306',
        upcDescription: 'Bebida',
        subcategoryId: 10,
        dateAdded: new Date('2026-01-15T14:30:00.000Z'),
        updatedDate: new Date('2026-01-16T10:00:00.000Z'),
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
      });
    });

    it('el token del body nunca llega al repositorio', async () => {
      await service.create(body({ token: 'secreto' }), admin);
      expect(JSON.stringify(insert.mock.calls[0][0])).not.toContain('secreto');
    });

    it('si falta la auditoría usa la fecha actual y el usuario autenticado', async () => {
      await service.create(body(), admin);

      expect(findUsernameById).toHaveBeenCalledWith(1);
      expect(insert).toHaveBeenCalledWith(
        expect.objectContaining({
          dateAdded: NOW,
          updatedDate: NOW,
          addedBy: 'admin@prueba.local',
          modifiedBy: 'admin@prueba.local',
          upcDescription: null,
        }),
      );
    });

    it('no consulta al usuario si el formulario ya trae addedBy y modifiedBy', async () => {
      await service.create(body({ addedBy: 'a', modifiedBy: 'b' }), admin);
      expect(findUsernameById).not.toHaveBeenCalled();
    });

    it('busca la subcategoría por la pareja (categoría, subcategoría)', async () => {
      await service.create(body(), admin);
      expect(findSubcategoryId).toHaveBeenCalledWith('BEB', 'BEB-ENE');
    });

    it('devuelve el producto creado con el formato público', async () => {
      const result = await service.create(body(), admin);

      expect(findById).toHaveBeenCalledWith(7);
      expect(result).toMatchObject({
        id: 7,
        upcCode: '795106933306',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: '2025-11-26T17:03:38Z',
      });
    });

    it('si la subcategoría no pertenece a la categoría responde 400 y no guarda nada', async () => {
      findSubcategoryId.mockResolvedValue(null);

      const attempt = service.create(
        body({ categoryCode: 'BEB', subCategoryCode: 'LAC-LEC' }),
        admin,
      );

      await expect(attempt).rejects.toThrow(BadRequestException);
      await expect(attempt).rejects.toThrow(
        'La subcategoría LAC-LEC no pertenece a la categoría BEB',
      );
      expect(insert).not.toHaveBeenCalled();
    });

    it('si el upcCode ya existe responde 409 con un mensaje claro', async () => {
      insert.mockRejectedValue(uniqueViolation());

      const attempt = service.create(body(), admin);

      await expect(attempt).rejects.toThrow(ConflictException);
      await expect(attempt).rejects.toThrow(
        'El upcCode 795106933306 ya existe',
      );
    });

    it('un error de base de datos distinto de la unicidad se propaga sin cambios', async () => {
      const failure = new Error('conexión perdida');
      insert.mockRejectedValue(failure);

      await expect(service.create(body(), admin)).rejects.toBe(failure);
    });
  });

  describe('update', () => {
    it('si el producto no existe responde 404 y no actualiza', async () => {
      findById.mockResolvedValue(null);

      const attempt = service.update(99, body(), admin);

      await expect(attempt).rejects.toThrow(NotFoundException);
      await expect(attempt).rejects.toThrow('El producto 99 no existe');
      expect(update).not.toHaveBeenCalled();
    });

    it('reemplaza los datos del producto con los recibidos', async () => {
      await service.update(
        7,
        body({
          upcCode: '010433218194',
          upcDescription: 'Nueva descripción',
          addedBy: 'mrivera',
          modifiedBy: 'jlopez',
          dateAdded: '2026-01-15T14:30:00Z',
          updatedDate: '2026-02-01T09:00:00Z',
        }),
        admin,
      );

      expect(update).toHaveBeenCalledWith(7, {
        upcCode: '010433218194',
        upcDescription: 'Nueva descripción',
        subcategoryId: 10,
        dateAdded: new Date('2026-01-15T14:30:00.000Z'),
        updatedDate: new Date('2026-02-01T09:00:00.000Z'),
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
      });
    });

    it('si no vienen, conserva dateAdded y addedBy originales y actualiza updatedDate y modifiedBy', async () => {
      await service.update(7, body(), admin);

      expect(update).toHaveBeenCalledWith(
        7,
        expect.objectContaining({
          dateAdded: new Date('2025-11-26T17:03:38.000Z'),
          addedBy: 'dhernandez',
          updatedDate: NOW,
          modifiedBy: 'admin@prueba.local',
        }),
      );
    });

    it('es un reemplazo completo: sin upcDescription queda en null', async () => {
      await service.update(7, body(), admin);
      expect(update).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ upcDescription: null }),
      );
    });

    it('si la subcategoría no pertenece a la categoría responde 400 y no actualiza', async () => {
      findSubcategoryId.mockResolvedValue(null);

      await expect(
        service.update(7, body({ subCategoryCode: 'LAC-LEC' }), admin),
      ).rejects.toThrow(BadRequestException);
      expect(update).not.toHaveBeenCalled();
    });

    it('si el nuevo upcCode ya lo usa otro producto responde 409', async () => {
      update.mockRejectedValue(uniqueViolation());

      await expect(service.update(7, body(), admin)).rejects.toThrow(
        'El upcCode 795106933306 ya existe',
      );
    });

    it('devuelve el producto actualizado', async () => {
      const result = await service.update(7, body(), admin);
      expect(result).toMatchObject({ id: 7, categoryCode: 'BEB' });
    });
  });
  describe('remove', () => {
    it('borra el producto por su id y no devuelve nada', async () => {
      await expect(service.remove(7)).resolves.toBeUndefined();
      expect(deleteById).toHaveBeenCalledWith(7);
    });

    it('si el producto no existe responde 404 con un mensaje claro', async () => {
      deleteById.mockResolvedValue(false);

      const attempt = service.remove(99);

      await expect(attempt).rejects.toThrow(NotFoundException);
      await expect(attempt).rejects.toThrow('El producto 99 no existe');
    });

    it('borra con una sola operación: no consulta antes si existe', async () => {
      await service.remove(7);
      expect(findById).not.toHaveBeenCalled();
    });
  });
});
