import { Module } from '@nestjs/common';
import { SiteSettingsModule } from '../../site-settings/site-settings.module';
import { PublicSiteSettingsController } from './public-site-settings.controller';

@Module({
  imports: [SiteSettingsModule],
  controllers: [PublicSiteSettingsController],
})
export class PublicSiteSettingsModule {}
