import { Role } from '../../auth/enums/role.enum';

export interface JwtPayload {
  sub: number;
  role: Role;
}
