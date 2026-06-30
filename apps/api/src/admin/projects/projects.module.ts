import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AdminProjectsController } from './projects.controller';
import { AdminProjectsService } from './projects.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FileValidationService } from '../../common/services/file-validation.service';
import { FileStorageService } from '../../common/services/file-storage.service';
import { FileUploadConfig } from '../../config/file-upload.config';

@Module({
  imports: [AuditLogsModule],
  controllers: [AdminProjectsController],
  providers: [
    AdminProjectsService,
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
  exports: [AdminProjectsService],
})
export class AdminProjectsModule {}
