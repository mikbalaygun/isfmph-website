import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ApplicationStatus, MembershipPaymentStatus } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class FilterMembershipApplicationsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by application status',
    enum: ApplicationStatus,
  })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @ApiPropertyOptional({
    description: 'Filter by payment status',
    enum: MembershipPaymentStatus,
  })
  @IsOptional()
  @IsEnum(MembershipPaymentStatus)
  paymentStatus?: MembershipPaymentStatus;
}
