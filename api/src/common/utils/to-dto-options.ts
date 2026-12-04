import { ClassTransformOptions } from 'class-transformer';

/**
 * Opciones para convertir entidades en DTOs de salida con `plainToInstance`.
 * `excludeExtraneousValues` hace que solo salgan las propiedades marcadas con
 * `@Expose()`: lo que no se declara en el DTO no se filtra por accidente.
 */
export const TO_DTO_OPTIONS: ClassTransformOptions = {
  excludeExtraneousValues: true,
};
