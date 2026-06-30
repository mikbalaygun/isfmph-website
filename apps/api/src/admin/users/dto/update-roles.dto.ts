import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class UpdateRolesDto {
  @ApiProperty({
    example: ['ADMIN', 'USER'],
    description: 'Role names to assign to the user',
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  roleNames!: string[];
}
