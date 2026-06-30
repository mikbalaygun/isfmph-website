import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AdminGuidelinesController } from './guidelines.controller';
import { AdminGuidelinesService } from './guidelines.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FileValidationService } from '../../common/services/file-validation.service';
import { FileStorageService } from '../../common/services/file-storage.service';
import { FileUploadConfig } from '../../config/file-upload.config';

@Module({
  imports: [AuditLogsModule],
  controllers: [AdminGuidelinesController],
  providers: [
    AdminGuidelinesService,
    FileUploadService,
    FileValidationService,
    FileStorageService,
    {
      provide: FileUploadConfig,
      useFactory: (configService: ConfigService) =>
        new FileUploadConfig(configService),
      inject: [ConfigService],
    },
  ],
  exports: [AdminGuidelinesService],
})
export class AdminGuidelinesModule {}
