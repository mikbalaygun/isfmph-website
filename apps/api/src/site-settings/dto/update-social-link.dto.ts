import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSocialLinkDto {
  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsUrl({
    require_protocol: true,
  })
  url!: string;

  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  ariaLabel!: string;

  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}
