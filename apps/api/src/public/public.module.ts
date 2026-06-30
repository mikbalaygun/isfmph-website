import { Module } from '@nestjs/common';

import { PublicNewsController } from './news/public-news.controller';
import { PublicNewsService } from './news/public-news.service';

import { PublicBoardMembersController } from './board-members/public-board-members.controller';
import { PublicBoardMembersService } from './board-members/public-board-members.service';

import { PublicProjectsController } from './projects/public-projects.controller';
import { PublicProjectsService } from './projects/public-projects.service';

import { PublicGuidelinesController } from './guidelines/public-guidelines.controller';
import { PublicGuidelinesService } from './guidelines/public-guidelines.service';

import { PublicMedicineController } from './medicine/public-medicine.controller';
import { PublicMedicineService } from './medicine/public-medicine.service';

import { PublicFilesController } from './files/public-files.controller';
import { PublicFilesService } from './files/public-files.service';

import { PublicMembershipController } from './membership/public-membership.controller';
import { PublicMembershipService } from './membership/public-membership.service';
import { PublicMembershipPaymentSettingsModule } from './membership-payment-settings/public-membership-payment-settings.module';
import { PublicSiteSettingsModule } from './site-settings/public-site-settings.module';

import { FileUploadService } from '../common/services/file-upload.service';
import { FileValidationService } from '../common/services/file-validation.service';
import { FileStorageService } from '../common/services/file-storage.service';
import { FileUploadConfig } from '../config/file-upload.config';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [PublicMembershipPaymentSettingsModule, PublicSiteSettingsModule],
  controllers: [
    PublicNewsController,
    PublicBoardMembersController,
    PublicProjectsController,
    PublicGuidelinesController,
    PublicMedicineController,
    PublicFilesController,
    PublicMembershipController,
  ],
  providers: [
    PublicNewsService,
    PublicBoardMembersService,
    PublicProjectsService,
    PublicGuidelinesService,
    PublicMedicineService,
    PublicFilesService,
    PublicMembershipService,
    FileUploadService,
    FileValidationService,
    FileStorageService,
    {
      provide: FileUploadConfig,
      useFactory: (configService: ConfigService) => new FileUploadConfig(configService),
      inject: [ConfigService],
    },
  ],
})
export class PublicModule {}
