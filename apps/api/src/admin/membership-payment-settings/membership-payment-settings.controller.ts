import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MembershipPaymentSettingsResponseDto } from '../../membership-payment-settings/dto/membership-payment-settings-response.dto';
import { UpdateMembershipPaymentSettingsDto } from '../../membership-payment-settings/dto/update-membership-payment-settings.dto';
import { MembershipPaymentSettingsService } from '../../membership-payment-settings/membership-payment-settings.service';

interface AuthenticatedRequest extends Request {
  user: { userId: string };
}

@ApiTags('Admin - Membership Payment Settings')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/membership-payment-settings')
export class AdminMembershipPaymentSettingsController {
  constructor(
    private readonly membershipPaymentSettingsService: MembershipPaymentSettingsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get editable membership payment settings' })
  @ApiResponse({
    status: 200,
    type: MembershipPaymentSettingsResponseDto,
  })
  async findOne(): Promise<MembershipPaymentSettingsResponseDto> {
    return this.membershipPaymentSettingsService.getSettings();
  }

  @Patch()
  @ApiOperation({ summary: 'Update membership payment settings' })
  @ApiResponse({
    status: 200,
    type: MembershipPaymentSettingsResponseDto,
  })
  async update(
    @Body() dto: UpdateMembershipPaymentSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<MembershipPaymentSettingsResponseDto> {
    const settings = await this.membershipPaymentSettingsService.updateSettings(
      dto,
    );

    await this.auditLogsService.createLog(
      req.user.userId,
      'MEMBERSHIP_PAYMENT_SETTINGS_UPDATED',
      'MembershipPaymentSettings',
      'default',
      settings,
    );

    return settings;
  }
}
