import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGuidelineDto {
  @ApiProperty({ description: 'Guideline title' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ description: 'Full guideline content (rich text)' })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({ description: 'Whether the guideline is published', default: false })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
