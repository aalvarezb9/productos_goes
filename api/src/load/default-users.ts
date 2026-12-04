import { Role } from '../auth/enums/role.enum';

export interface SeedUser {
  username: string;
  /** Sin cifrar: el enunciado exige poder consultarla en la base. */
  password: string;
  role: Role;
}

/** Usuarios que crea la carga inicial (sección 7 del enunciado). */
export const DEFAULT_USERS: readonly SeedUser[] = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: Role.ADMIN },
  {
    username: 'manager@prueba.local',
    password: 'Manager123!',
    role: Role.MANAGER,
  },
];
