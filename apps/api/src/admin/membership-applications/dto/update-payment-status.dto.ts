import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MembershipPaymentStatus } from '@prisma/client';

export class UpdatePaymentStatusDto {
  @ApiProperty({ enum: MembershipPaymentStatus })
  @IsEnum(MembershipPaymentStatus)
  paymentStatus!: MembershipPaymentStatus;

  @ApiPropertyOptional({
    description: 'Optional note about the payment verification change',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  paymentNote?: string;
}
