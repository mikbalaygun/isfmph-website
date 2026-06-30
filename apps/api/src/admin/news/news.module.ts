import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AdminNewsController } from './news.controller';
import { AdminNewsService } from './news.service';

@Module({
  imports: [AuditLogsModule],
  controllers: [AdminNewsController],
  providers: [AdminNewsService],
  exports: [AdminNewsService],
})
export class AdminNewsModule {}
