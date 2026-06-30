import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    example: 'a1b2c3d4...',
    description: 'Refresh token received during login or previous refresh',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
