import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { JWT_SECRET_HEADER } from './auth/auth.constants';

export const SWAGGER_PATH = 'api/docs';
export const SWAGGER_JSON_PATH = 'api/docs-json';

/** Monta Swagger en `/api/docs` y el JSON de OpenAPI en `/api/docs-json`. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('API Catálogo de Productos UPC')
    .setDescription(
      'API para consultar y administrar el catálogo de productos. ' +
        'Todas las peticiones deben enviar el header X-Jwt-Secret.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addApiKey(
      { type: 'apiKey', name: JWT_SECRET_HEADER, in: 'header' },
      JWT_SECRET_HEADER,
    )
    .addSecurityRequirements(JWT_SECRET_HEADER)
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(SWAGGER_PATH, app, document, {
    jsonDocumentUrl: SWAGGER_JSON_PATH,
  });
}
