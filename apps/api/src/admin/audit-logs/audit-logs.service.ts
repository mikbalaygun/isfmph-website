import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FilterAuditLogsDto } from './dto/filter-audit-logs.dto';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async createLog(
    actorUserId: string,
    action: string,
    entity: string,
    entityId: string | null,
    payload: unknown,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action,
        entity,
        entityId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        payloadJson: (payload ?? null) as any,
      },
    });
  }

  async findAll(dto: FilterAuditLogsDto) {
    const { page = 1, limit = 20, action, entity, actorUserId } = dto;
    const skip = (page - 1) * limit;

    const where: Record<string, string> = {};
    if (action) where.action = action;
    if (entity) where.entity = entity;
    if (actorUserId) where.actorUserId = actorUserId;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }
}
