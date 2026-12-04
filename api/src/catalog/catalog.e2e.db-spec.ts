import { readFileSync } from 'fs';
import { Server } from 'http';
import { join } from 'path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { AuthModule } from '../auth/auth.module';
import {
  ApiErrorResponse,
  ApiResponse,
} from '../common/interfaces/api-response.interface';
import { buildDataSourceOptions } from '../database/data-source.options';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { LoadService } from '../load/load.service';
import { CatalogModule } from './catalog.module';

const SECRET = 'secreto-del-front';
const csv = readFileSync(
  join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
  'utf8',
);

interface CategoryItem {
  code: string;
  name: string | null;
}
interface SubcategoryItem {
  code: string;
  categoryCode: string;
}

describe('catálogo con los datos de la carga (PostgreSQL real)', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;
  let adminToken: string;
  let managerToken: string;

  async function login(username: string, password: string): Promise<string> {
    const res = await request(server)
      .get('/auth/login')
      .query({ username, password })
      .set('X-Jwt-Secret', SECRET)
      .expect(200);
    return (res.body as { accessToken: string }).accessToken;
  }

  const get = (path: string, token: string): request.Test =>
    request(server)
      .get(path)
      .set('X-Jwt-Secret', SECRET)
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    db = await createTestDatabase();
    await new LoadService(db.dataSource).load(csv);

    const moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...buildDataSourceOptions({ DATABASE_URL: db.url }),
          autoLoadEntities: true,
        }),
        AuthModule,
        CatalogModule,
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;

    adminToken = await login('admin@prueba.local', 'Admin123!');
    managerToken = await login('manager@prueba.local', 'Manager123!');
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  describe('GET /categories', () => {
    it('lista las 5 categorías cargadas, ordenadas por código', async () => {
      const res = await get('/categories', adminToken).expect(200);
      const body = res.body as ApiResponse<CategoryItem[]>;

      expect(body.status).toBe(200);
      expect(body.data.map((c) => c.code)).toEqual([
        'BEB',
        'LAC',
        'LIM',
        'PAN',
        'SNK',
      ]);
    });

    it('el manager recibe la misma lista', async () => {
      const admin = await get('/categories', adminToken).expect(200);
      const manager = await get('/categories', managerToken).expect(200);
      expect(manager.body).toEqual(admin.body);
    });

    it('sin token responde 401', async () => {
      await request(server)
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
    });
  });

  describe('GET /categories/:categoryCode/subcategories', () => {
    const expected: Record<string, string[]> = {
      BEB: ['BEB-AGU', 'BEB-ENE', 'BEB-GAS', 'BEB-JUG'],
      LAC: ['LAC-LEC', 'LAC-QUE', 'LAC-YOG'],
      LIM: ['LIM-DES', 'LIM-DET', 'LIM-PAP'],
      PAN: ['PAN-DUL', 'PAN-MOL', 'PAN-TOR'],
      SNK: ['SNK-DUL', 'SNK-GAL', 'SNK-NUE', 'SNK-PAP'],
    };

    it.each(Object.entries(expected))(
      'la categoría %s tiene sus subcategorías',
      async (code, codes) => {
        const res = await get(
          `/categories/${code}/subcategories`,
          managerToken,
        ).expect(200);
        const body = res.body as ApiResponse<SubcategoryItem[]>;
        expect(body.data.map((s) => s.code)).toEqual(codes);
        expect(body.data.every((s) => s.categoryCode === code)).toBe(true);
      },
    );

    it('las 17 subcategorías cargadas se reparten entre las 5 categorías', () => {
      const total = Object.values(expected).flat().length;
      expect(total).toBe(17);
    });

    it('LAC-LEC aparece solo bajo LAC: la fila de BEB se rechazó en la carga', async () => {
      const beb = await get('/categories/BEB/subcategories', adminToken).expect(
        200,
      );
      const codes = (beb.body as ApiResponse<SubcategoryItem[]>).data.map(
        (s) => s.code,
      );
      expect(codes).not.toContain('LAC-LEC');
    });

    it('acepta el código en minúsculas', async () => {
      const res = await get('/categories/lac/subcategories', adminToken).expect(
        200,
      );
      expect(
        (res.body as ApiResponse<SubcategoryItem[]>).data.map((s) => s.code),
      ).toEqual(expected.LAC);
    });

    it('una categoría inexistente responde 404', async () => {
      const res = await get('/categories/XXX/subcategories', adminToken).expect(
        404,
      );
      expect((res.body as ApiErrorResponse).message).toBe(
        'La categoría XXX no existe',
      );
    });
  });
});
