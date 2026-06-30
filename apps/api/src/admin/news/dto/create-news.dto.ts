import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateNewsDto {
  @ApiProperty({ description: 'News article title' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ description: 'Short excerpt/summary' })
  @IsString()
  @IsNotEmpty()
  excerpt!: string;

  @ApiProperty({ description: 'Full article content (rich text)' })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({ description: 'Cover image file path' })
  @IsOptional()
  @IsString()
  coverImagePath?: string;

  @ApiPropertyOptional({ description: 'Whether the article is published', default: false })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
