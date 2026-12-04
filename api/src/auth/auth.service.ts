import { Injectable, UnauthorizedException } from '@nestjs/common';
import { sign } from 'jsonwebtoken';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { LoginResponseDto } from './dto/login-response.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersRepository) {}

  /**
   * Valida las credenciales y firma un JWT HS256 con el secreto recibido del
   * Front. El token lleva el rol y no expira, por eso no se indica `expiresIn`.
   */
  async login(
    username: string,
    password: string,
    secret: string,
  ): Promise<LoginResponseDto> {
    const user = await this.users.findByUsername(username);
    if (!user) {
      throw new UnauthorizedException('Usuario no existe');
    }
    if (user.password !== password) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }

    const payload: JwtPayload = { sub: user.id, role: user.role };
    const accessToken = this.signToken(payload, secret);
    return { accessToken };
  }

  /**
   * Firma fuera de la respuesta para capturar cualquier fallo y señalarlo como
   * un error del login, conservando el error original como causa.
   */
  private signToken(payload: JwtPayload, secret: string): string {
    try {
      return sign(payload, secret, { algorithm: 'HS256' });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Error en el login: no se pudo firmar el token (${reason})`,
        {
          cause: error,
        },
      );
    }
  }
}
