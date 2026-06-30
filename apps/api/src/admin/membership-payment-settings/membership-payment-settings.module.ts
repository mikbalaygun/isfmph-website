import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { MembershipPaymentSettingsModule } from '../../membership-payment-settings/membership-payment-settings.module';
import { AdminMembershipPaymentSettingsController } from './membership-payment-settings.controller';

@Module({
  imports: [MembershipPaymentSettingsModule, AuditLogsModule],
  controllers: [AdminMembershipPaymentSettingsController],
})
export class AdminMembershipPaymentSettingsModule {}
