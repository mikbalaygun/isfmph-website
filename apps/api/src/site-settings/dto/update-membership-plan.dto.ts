import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateMembershipPlanDto {
  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  @Transform(({ value }) =>
    value === null || value === '' || value === undefined ? null : Number(value),
  )
  @IsOptional()
  @IsInt()
  @Min(0)
  fee?: number | null;

  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  currency!: string;

  @ApiProperty({ type: [String] })
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((item) => (typeof item === 'string' ? item.trim() : item))
      : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  benefits!: string[];

  @ApiProperty()
  @IsBoolean()
  isPopular!: boolean;

  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}
