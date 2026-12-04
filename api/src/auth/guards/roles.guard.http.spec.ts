import { Server } from 'http';
import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { ApiErrorResponse } from '../../common/interfaces/api-response.interface';
import { Public } from '../decorators/public.decorator';
import { Roles } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const SECRET = 'secreto-del-front';

const tokenOf = (role: Role, sub: number): string =>
  sign({ sub, role }, SECRET, { algorithm: 'HS256' });
const adminToken = tokenOf(Role.ADMIN, 1);
const managerToken = tokenOf(Role.MANAGER, 2);

class CreateDto {
  @IsString()
  name!: string;

  @IsString()
  token!: string;
}

@Controller('products')
class ProductsProbeController {
  /** Lectura: la pueden hacer ambos roles. */
  @Roles(Role.ADMIN, Role.MANAGER)
  @Get()
  list(): string[] {
    return ['a'];
  }

  /** Sin @Roles(): basta con estar autenticado. */
  @Get('any')
  anyone(): { ok: boolean } {
    return { ok: true };
  }

  /** Escritura: solo admin. */
  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateDto): { name: string } {
    return { name: dto.name };
  }

  @Roles(Role.ADMIN)
  @Get(':id/delete')
  remove(): { deleted: boolean } {
    return { deleted: true };
  }

  @Public()
  @Roles(Role.ADMIN)
  @Get('open')
  open(): { open: boolean } {
    return { open: true };
  }
}

@Roles(Role.ADMIN)
@Controller('reports')
class ClassLevelController {
  @Get()
  adminOnly(): { ok: boolean } {
    return { ok: true };
  }

  /** El decorador del método manda sobre el de la clase. */
  @Roles(Role.MANAGER)
  @Get('manager')
  managerOnly(): { ok: boolean } {
    return { ok: true };
  }
}

describe('RolesGuard con JwtAuthGuard (HTTP)', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsProbeController, ClassLevelController],
      // El orden importa: primero se autentica y después se comprueba el rol.
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  const as = (
    token: string,
  ): { 'X-Jwt-Secret': string; Authorization: string } => ({
    'X-Jwt-Secret': SECRET,
    Authorization: `Bearer ${token}`,
  });

  describe('lecturas (admin y manager)', () => {
    it('el admin puede consultar', async () => {
      await request(server).get('/products').set(as(adminToken)).expect(200);
    });

    it('el manager puede consultar', async () => {
      const res = await request(server)
        .get('/products')
        .set(as(managerToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: ['a'] });
    });
  });

  describe('escritura (solo admin)', () => {
    it('el admin puede crear, con el token en el body', async () => {
      const res = await request(server)
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send({ name: 'x', token: adminToken })
        .expect(201);
      expect(res.body).toEqual({ status: 201, data: { name: 'x' } });
    });

    it('el manager recibe 403 al crear, con la envoltura de error', async () => {
      const res = await request(server)
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send({ name: 'x', token: managerToken })
        .expect(403);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 403,
        data: null,
        message: 'No tienes permisos para realizar esta operación',
      });
    });

    it('el admin puede eliminar y el manager recibe 403', async () => {
      await request(server)
        .get('/products/7/delete')
        .set(as(adminToken))
        .expect(200);
      await request(server)
        .get('/products/7/delete')
        .set(as(managerToken))
        .expect(403);
    });
  });

  describe('orden de los guards', () => {
    it('sin X-Jwt-Secret responde 400, no 401: primero se autentica', async () => {
      await request(server).post('/products').send({ name: 'x' }).expect(400);
    });

    it('sin token responde 401, no 403: el rol se comprueba después', async () => {
      await request(server)
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send({ name: 'x', token: 'basura' })
        .expect(401);
    });

    it('un token válido de un rol sin permiso nunca llega a ejecutar la ruta', async () => {
      const res = await request(server)
        .get('/products/1/delete')
        .set(as(managerToken))
        .expect(403);
      expect(res.body).not.toHaveProperty('data.deleted');
    });
  });

  describe('otras reglas', () => {
    it('sin @Roles() basta con estar autenticado', async () => {
      await request(server)
        .get('/products/any')
        .set(as(managerToken))
        .expect(200);
      await request(server)
        .get('/products/any')
        .set(as(adminToken))
        .expect(200);
    });

    it('una ruta @Public() ignora también los roles', async () => {
      await request(server).get('/products/open').expect(200);
    });

    it('@Roles() de la clase se aplica a todos sus métodos', async () => {
      await request(server).get('/reports').set(as(adminToken)).expect(200);
      await request(server).get('/reports').set(as(managerToken)).expect(403);
    });

    it('@Roles() del método tiene prioridad sobre el de la clase', async () => {
      await request(server)
        .get('/reports/manager')
        .set(as(managerToken))
        .expect(200);
      await request(server)
        .get('/reports/manager')
        .set(as(adminToken))
        .expect(403);
    });
  });
});
