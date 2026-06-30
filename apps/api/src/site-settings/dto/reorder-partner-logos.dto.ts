import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReorderPartnerLogoItemDto {
  @ApiProperty({ description: 'Partner logo UUID' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ description: 'New display order value' })
  @IsInt()
  @Min(0)
  displayOrder!: number;
}

export class ReorderPartnerLogosDto {
  @ApiProperty({
    description: 'Array of partner logo IDs with new display order values',
    type: [ReorderPartnerLogoItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderPartnerLogoItemDto)
  items!: ReorderPartnerLogoItemDto[];
}
