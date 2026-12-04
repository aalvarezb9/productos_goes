import { CustomDecorator, SetMetadata } from '@nestjs/common';

export const SKIP_ENVELOPE_KEY = 'skipEnvelope';

/** Excluye la ruta de la envoltura estándar `{ status, data }`. */
export const SkipEnvelope = (): CustomDecorator<string> =>
  SetMetadata(SKIP_ENVELOPE_KEY, true);
