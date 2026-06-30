import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface DashboardStats {
  totalUsers: number;
  pendingApplications: number;
  totalNews: number;
  totalProjects: number;
  recentAuditLogs: unknown[];
  recentApplications: unknown[];
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(): Promise<DashboardStats> {
    const [
      totalUsers,
      pendingApplications,
      totalNews,
      totalProjects,
      recentAuditLogs,
      recentApplications,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.membershipApplication.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.newsArticle.count(),
      this.prisma.scientificProject.count(),
      this.prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.membershipApplication.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      totalUsers,
      pendingApplications,
      totalNews,
      totalProjects,
      recentAuditLogs,
      recentApplications,
    };
  }
}
