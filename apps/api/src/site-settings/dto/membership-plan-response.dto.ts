import { ApiProperty } from '@nestjs/swagger';

export class MembershipPlanResponseDto {
  @ApiProperty()
  key!: string;

  @ApiProperty()
  slug!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ nullable: true })
  fee!: number | null;

  @ApiProperty()
  currency!: string;

  @ApiProperty({ type: [String] })
  benefits!: string[];

  @ApiProperty()
  displayOrder!: number;

  @ApiProperty()
  isPopular!: boolean;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
