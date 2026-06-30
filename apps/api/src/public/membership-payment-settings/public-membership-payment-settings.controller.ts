import { Controller, Get } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { MembershipPaymentSettingsResponseDto } from '../../membership-payment-settings/dto/membership-payment-settings-response.dto';
import { MembershipPaymentSettingsService } from '../../membership-payment-settings/membership-payment-settings.service';

@ApiTags('Public - Membership Payment Settings')
@Controller('api/membership-payment-settings')
export class PublicMembershipPaymentSettingsController {
  constructor(
    private readonly membershipPaymentSettingsService: MembershipPaymentSettingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get public bank transfer details for membership payments' })
  @ApiResponse({
    status: 200,
    type: MembershipPaymentSettingsResponseDto,
  })
  async findOne(): Promise<MembershipPaymentSettingsResponseDto> {
    return this.membershipPaymentSettingsService.getSettings();
  }
}
