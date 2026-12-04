import { HttpStatus, Type, applyDecorators } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiResponse as SwaggerApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { ApiErrorResponseDto, ApiResponseDto } from './api-response.dto';

export interface ApiEnvelopeOptions {
  /** `true` para findAll / query: `data` es un arreglo de objetos. */
  isArray?: boolean;
  /** Código HTTP de éxito. Por defecto 200. */
  status?: number;
  description?: string;
}

/** Documenta una respuesta exitosa envuelta en `{ status, data }`. */
export function ApiEnvelope(
  model: Type<object>,
  options: ApiEnvelopeOptions = {},
): ReturnType<typeof applyDecorators> {
  const { isArray = false, status = HttpStatus.OK, description } = options;
  const modelRef = { $ref: getSchemaPath(model) };

  return applyDecorators(
    ApiExtraModels(ApiResponseDto, model),
    SwaggerApiResponse({
      status,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(ApiResponseDto) },
          {
            properties: {
              data: isArray ? { type: 'array', items: modelRef } : modelRef,
            },
          },
        ],
      },
    }),
  );
}

/** Documenta una respuesta de error con la envoltura de error estándar. */
export function ApiErrorEnvelope(
  status: number,
  description: string,
): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiExtraModels(ApiErrorResponseDto),
    SwaggerApiResponse({
      status,
      description,
      schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
    }),
  );
}

/** Documenta una respuesta exitosa sin cuerpo: `{ status, data: null }`. */
export function ApiEmptyEnvelope(
  description: string,
  status: number = HttpStatus.OK,
): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiExtraModels(ApiResponseDto),
    SwaggerApiResponse({
      status,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(ApiResponseDto) },
          {
            properties: {
              data: { type: 'object', nullable: true, example: null },
            },
          },
        ],
      },
    }),
  );
}
