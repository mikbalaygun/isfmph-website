import { ApiProperty } from '@nestjs/swagger';

export class SocialLinkResponseDto {
  @ApiProperty()
  platform!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty()
  ariaLabel!: string;

  @ApiProperty()
  displayOrder!: number;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
