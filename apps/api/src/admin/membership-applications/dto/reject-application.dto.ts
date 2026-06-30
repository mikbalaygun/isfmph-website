import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RejectApplicationDto {
  @ApiPropertyOptional({ description: 'Optional note explaining the rejection reason' })
  @IsOptional()
  @IsString()
  reviewNote?: string;
}
