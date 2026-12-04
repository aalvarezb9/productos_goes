import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipEnvelope } from '../common/decorators/skip-envelope.decorator';
import { ApiErrorEnvelope } from '../common/swagger/api-envelope.decorator';
import { AuthService } from './auth.service';
import { JwtSecret } from './decorators/jwt-secret.decorator';
import { Public } from './decorators/public.decorator';
import { LoginQueryDto } from './dto/login-query.dto';
import { LoginResponseDto } from './dto/login-response.dto';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('login')
  @SkipEnvelope()
  @ApiOperation({
    summary: 'Inicia sesión y devuelve el token',
    description:
      'No requiere token. El header X-Jwt-Secret define con qué secreto se firma el token. ' +
      'La respuesta no usa la envoltura { status, data }.',
  })
  @ApiOkResponse({
    type: LoginResponseDto,
    description: 'Token JWT HS256 con el rol incluido y sin expiración',
  })
  @ApiErrorEnvelope(
    HttpStatus.BAD_REQUEST,
    'Falta el header X-Jwt-Secret, el username o el password',
  )
  @ApiErrorEnvelope(
    HttpStatus.UNAUTHORIZED,
    'Usuario no existe o contraseña incorrecta',
  )
  @ApiErrorEnvelope(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'Error en el login: no se pudo firmar el token',
  )
  login(
    @Query() query: LoginQueryDto,
    @JwtSecret() secret: string,
  ): Promise<LoginResponseDto> {
    return this.auth.login(query.username, query.password, secret);
  }
}
