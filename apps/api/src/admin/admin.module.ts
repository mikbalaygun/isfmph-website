import { Module } from '@nestjs/common';
import { AdminUsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AdminNewsModule } from './news/news.module';
import { AdminBoardMembersModule } from './board-members/board-members.module';
import { AdminProjectsModule } from './projects/projects.module';
import { AdminGuidelinesModule } from './guidelines/guidelines.module';
import { AdminMedicineModule } from './medicine/medicine.module';
import { AdminMembershipApplicationsModule } from './membership-applications/membership-applications.module';
import { AdminMembershipPaymentSettingsModule } from './membership-payment-settings/membership-payment-settings.module';
import { AdminSiteSettingsModule } from './site-settings/site-settings.module';
import { AdminUploadsModule } from './uploads/uploads.module';
import { AdminDashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [AdminUsersModule, RolesModule, AuditLogsModule, AdminNewsModule, AdminBoardMembersModule, AdminProjectsModule, AdminGuidelinesModule, AdminMedicineModule, AdminMembershipApplicationsModule, AdminMembershipPaymentSettingsModule, AdminSiteSettingsModule, AdminUploadsModule, AdminDashboardModule],
})
export class AdminModule {}
