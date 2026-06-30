import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'EDITOR', description: 'Unique role name' })
  @IsString()
  @IsNotEmpty()
  name!: string;
}
