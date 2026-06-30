import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { SiteSettingsModule } from '../../site-settings/site-settings.module';
import { AdminSiteSettingsController } from './site-settings.controller';

@Module({
  imports: [SiteSettingsModule, AuditLogsModule],
  controllers: [AdminSiteSettingsController],
})
export class AdminSiteSettingsModule {}
