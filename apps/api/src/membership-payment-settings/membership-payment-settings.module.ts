import { Module } from '@nestjs/common';
import { MembershipPaymentSettingsService } from './membership-payment-settings.service';

@Module({
  providers: [MembershipPaymentSettingsService],
  exports: [MembershipPaymentSettingsService],
})
export class MembershipPaymentSettingsModule {}
