import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /** Búsqueda por la clave única `username`. */
  findByUsername(username: string): Promise<User | null> {
    return this.users.findOneBy({ username });
  }

  /** Búsqueda por la llave primaria; solo trae el nombre de usuario. */
  async findUsernameById(id: number): Promise<string | null> {
    const user = await this.users.findOne({
      select: { username: true },
      where: { id },
    });
    return user?.username ?? null;
  }
}
