import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AdminBoardMembersController } from './board-members.controller';
import { AdminBoardMembersService } from './board-members.service';

@Module({
  imports: [AuditLogsModule],
  controllers: [AdminBoardMembersController],
  providers: [AdminBoardMembersService],
  exports: [AdminBoardMembersService],
})
export class AdminBoardMembersModule {}
