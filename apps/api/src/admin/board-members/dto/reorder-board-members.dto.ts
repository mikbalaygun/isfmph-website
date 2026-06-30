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

export class ReorderItemDto {
  @ApiProperty({ description: 'Board member UUID' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ description: 'New display order value' })
  @IsInt()
  @Min(0)
  displayOrder!: number;
}

export class ReorderBoardMembersDto {
  @ApiProperty({ description: 'Array of board member IDs with new display orders', type: [ReorderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderItemDto)
  items!: ReorderItemDto[];
}
