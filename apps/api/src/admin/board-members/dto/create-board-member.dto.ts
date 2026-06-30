import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBoardMemberDto {
  @ApiProperty({ description: 'Full name of the board member' })
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ description: 'Academic/professional title' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ description: 'Position in the board' })
  @IsString()
  @IsNotEmpty()
  position!: string;

  @ApiProperty({ description: 'Short CV / biography (rich text)' })
  @IsString()
  @IsNotEmpty()
  shortCv!: string;

  @ApiPropertyOptional({ description: 'Photo file path' })
  @IsOptional()
  @IsString()
  photoPath?: string;

  @ApiPropertyOptional({ description: 'ORCID identifier' })
  @IsOptional()
  @IsString()
  orcidId?: string;

  @ApiPropertyOptional({ description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ description: 'Whether the member is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
