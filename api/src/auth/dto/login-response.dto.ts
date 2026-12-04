import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({
    description:
      'JWT HS256 firmado con el secreto del header X-Jwt-Secret, con el rol incluido y sin expiración',
  })
  accessToken!: string;
}
