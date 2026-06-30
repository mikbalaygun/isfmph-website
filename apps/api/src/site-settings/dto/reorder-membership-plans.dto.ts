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

export class ReorderMembershipPlanItemDto {
  @ApiProperty({ description: 'Membership plan key' })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiProperty({ description: 'New display order value' })
  @IsInt()
  @Min(0)
  displayOrder!: number;
}

export class ReorderMembershipPlansDto {
  @ApiProperty({
    description: 'Array of membership plan keys with new display order values',
    type: [ReorderMembershipPlanItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderMembershipPlanItemDto)
  items!: ReorderMembershipPlanItemDto[];
}
