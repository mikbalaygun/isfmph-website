import { Module } from '@nestjs/common';
import { MembershipPaymentSettingsModule } from '../../membership-payment-settings/membership-payment-settings.module';
import { PublicMembershipPaymentSettingsController } from './public-membership-payment-settings.controller';

@Module({
  imports: [MembershipPaymentSettingsModule],
  controllers: [PublicMembershipPaymentSettingsController],
})
export class PublicMembershipPaymentSettingsModule {}
