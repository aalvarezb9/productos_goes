import { Request } from 'express';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

/** Petición ya autenticada: el guard deja aquí el `{ sub, role }` del token. */
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}
