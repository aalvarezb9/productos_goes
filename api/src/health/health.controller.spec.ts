import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { OpenAPIObject } from '@nestjs/swagger';
import { TerminusModule, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { setupSwagger } from '../swagger.setup';
import { HealthController } from './health.controller';

interface HealthBody {
  status: string;
  info?: Record<string, { status: string; message?: string }>;
  error?: Record<string, { status: string; message?: string }>;
  details?: Record<string, { status: string }>;
  data?: unknown;
}

describe('HealthController', () => {
  let app: INestApplication;
  let server: Server;
  const pingCheck = jest.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TerminusModule],
      controllers: [HealthController],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
      .overrideProvider(TypeOrmHealthIndicator)
      .useValue({ pingCheck })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    setupSwagger(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    pingCheck.mockReset();
    pingCheck.mockResolvedValue({ database: { status: 'up' } });
  });

  describe('con la base de datos activa', () => {
    it('responde 200 e indica que la API y la base están activas', async () => {
      const res = await request(server).get('/health').expect(200);
      const body = res.body as HealthBody;

      expect(body.status).toBe('ok');
      expect(body.info?.api.status).toBe('up');
      expect(body.info?.database.status).toBe('up');
      expect(body.details).toEqual({
        api: { status: 'up' },
        database: { status: 'up' },
      });
    });

    it('usa el formato nativo de Terminus, sin la envoltura { status, data }: no es un endpoint que se consuma', async () => {
      const res = await request(server).get('/health').expect(200);
      expect(res.body).not.toHaveProperty('data');
    });

    it('comprueba la base con un tiempo límite', async () => {
      await request(server).get('/health').expect(200);
      expect(pingCheck).toHaveBeenCalledWith(
        'database',
        expect.objectContaining({ timeout: expect.any(Number) as number }),
      );
    });
  });

  describe('con la base de datos caída', () => {
    beforeEach(() => {
      pingCheck.mockResolvedValue({
        database: { status: 'down', message: 'connection refused' },
      });
    });

    it('responde 503 e indica qué componente falló y por qué', async () => {
      const res = await request(server).get('/health').expect(503);
      const body = res.body as HealthBody;

      expect(body.status).toBe('error');
      expect(body.error?.database).toEqual({
        status: 'down',
        message: 'connection refused',
      });
    });

    it('sigue informando que la API está activa', async () => {
      const res = await request(server).get('/health').expect(503);
      expect((res.body as HealthBody).info?.api.status).toBe('up');
    });

    it('conserva el cuerpo de Terminus y no lo reemplaza el filtro global de errores', async () => {
      const res = await request(server).get('/health').expect(503);
      expect(res.body).not.toHaveProperty('message');
      expect(res.body).not.toHaveProperty('data');
    });
  });

  describe('acceso', () => {
    it('es público: no pide token ni X-Jwt-Secret, para que cualquier herramienta de monitoreo pueda consultarlo', async () => {
      await request(server).get('/health').expect(200);
    });
  });

  it('queda documentado en Swagger con sus dos respuestas', async () => {
    const res = await request(server).get('/api/docs-json').expect(200);
    const operation = (res.body as OpenAPIObject).paths['/health'].get;

    expect(operation?.tags).toContain('Salud');
    expect(operation?.summary).toBeDefined();
    expect(Object.keys(operation?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '503']),
    );
  });
});
