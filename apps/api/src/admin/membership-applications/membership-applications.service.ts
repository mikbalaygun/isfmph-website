import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UploadedFile } from '@prisma/client';
import { ReadStream } from 'fs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FilterMembershipApplicationsDto } from './dto/filter-membership-applications.dto';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';

@Injectable()
export class AdminMembershipApplicationsService {
  private readonly logger = new Logger(AdminMembershipApplicationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: FilterMembershipApplicationsDto) {
    const { page = 1, limit = 20, status, paymentStatus } = dto;
    const skip = (page - 1) * limit;

    const where: Prisma.MembershipApplicationWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
    }

    const [data, total] = await Promise.all([
      this.prisma.membershipApplication.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.membershipApplication.count({ where }),
    ]);

    const applicationIds = data.map((application) => application.id);
    const fileCountRows =
      applicationIds.length > 0
        ? await this.prisma.uploadedFile.groupBy({
            by: ['entityId'],
            where: {
              entityType: 'MEMBERSHIP_APPLICATION',
              entityId: { in: applicationIds },
            },
            _count: { _all: true },
          })
        : [];

    const fileCountByApplicationId = new Map(
      fileCountRows
        .filter((row) => row.entityId !== null)
        .map((row) => [row.entityId as string, row._count._all]),
    );

    return {
      data: data.map((application) => ({
        ...application,
        fileCount: fileCountByApplicationId.get(application.id) ?? 0,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string) {
    const application = await this.prisma.membershipApplication.findUnique({
      where: { id },
      include: {
        reviewer: { select: { fullName: true } },
        paymentConfirmer: { select: { fullName: true } },
      },
    });
    if (!application) {
      throw new NotFoundException('Membership application not found');
    }

    const files = await this.fileUploadService.getFilesByEntity(
      'MEMBERSHIP_APPLICATION',
      id,
    );

    const fileMetadata = files.map((file) => ({
      id: file.id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      createdAt: file.createdAt,
    }));

    return {
      ...application,
      files: fileMetadata,
      fileCount: fileMetadata.length,
    };
  }

  async approve(id: string, actorUserId: string) {
    const application = await this.prisma.membershipApplication.findUnique({
      where: { id },
    });
    if (!application) {
      throw new NotFoundException('Membership application not found');
    }

    if (application.status !== 'PENDING') {
      throw new BadRequestException('Application already processed');
    }

    const updated = await this.prisma.membershipApplication.update({
      where: { id },
      data: {
        status: 'APPROVED',
        reviewedById: actorUserId,
        reviewedAt: new Date(),
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'APPLICATION_APPROVED',
      'MembershipApplication',
      id,
      { fullName: application.fullName, email: application.email },
    );

    return updated;
  }

  async reject(id: string, dto: RejectApplicationDto, actorUserId: string) {
    const application = await this.prisma.membershipApplication.findUnique({
      where: { id },
    });
    if (!application) {
      throw new NotFoundException('Membership application not found');
    }

    if (application.status !== 'PENDING') {
      throw new BadRequestException('Application already processed');
    }

    const updated = await this.prisma.membershipApplication.update({
      where: { id },
      data: {
        status: 'REJECTED',
        reviewedById: actorUserId,
        reviewedAt: new Date(),
        reviewNote: dto.reviewNote ?? null,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'APPLICATION_REJECTED',
      'MembershipApplication',
      id,
      {
        fullName: application.fullName,
        email: application.email,
        reviewNote: dto.reviewNote,
      },
    );

    return updated;
  }

  async updatePaymentStatus(
    id: string,
    dto: UpdatePaymentStatusDto,
    actorUserId: string,
  ) {
    const application = await this.prisma.membershipApplication.findUnique({
      where: { id },
    });
    if (!application) {
      throw new NotFoundException('Membership application not found');
    }

    if (application.status === 'REJECTED' && dto.paymentStatus === 'PAID') {
      throw new BadRequestException(
        'Rejected applications cannot be marked as paid',
      );
    }

    const updated = await this.prisma.membershipApplication.update({
      where: { id },
      data:
        dto.paymentStatus === 'PAID'
          ? {
              paymentStatus: 'PAID',
              paymentConfirmedById: actorUserId,
              paymentConfirmedAt: new Date(),
              paymentNote: dto.paymentNote ?? null,
            }
          : {
              paymentStatus: 'UNPAID',
              paymentConfirmedById: null,
              paymentConfirmedAt: null,
              paymentNote: dto.paymentNote ?? null,
            },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      dto.paymentStatus === 'PAID'
        ? 'APPLICATION_PAYMENT_MARKED_PAID'
        : 'APPLICATION_PAYMENT_MARKED_UNPAID',
      'MembershipApplication',
      id,
      {
        fullName: application.fullName,
        email: application.email,
        paymentStatus: dto.paymentStatus,
        paymentNote: dto.paymentNote,
      },
    );

    return updated;
  }

  /**
   * Retrieves a file for download, validating it belongs to the specified application.
   * @param applicationId - The membership application UUID
   * @param fileId - The file UUID
   * @param actorUserId - The user requesting the download
   * @returns Object containing the file stream and metadata
   * @throws NotFoundException if application or file not found, or file not associated
   */
  async getFileForDownload(
    applicationId: string,
    fileId: string,
    actorUserId: string,
  ): Promise<{ stream: ReadStream; file: UploadedFile }> {
    const application = await this.prisma.membershipApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      this.logger.warn(
        `Download attempt for non-existent application: ${applicationId} by user: ${actorUserId}`,
      );
      throw new NotFoundException('Membership application not found');
    }

    const { stream, file } = await this.fileUploadService.getFileStream(fileId);

    if (
      file.entityType !== 'MEMBERSHIP_APPLICATION' ||
      file.entityId !== applicationId
    ) {
      this.logger.warn(
        `File ${fileId} not associated with application ${applicationId}, requested by user: ${actorUserId}`,
      );
      throw new NotFoundException(
        `File with ID ${fileId} not found for this application`,
      );
    }

    await this.auditLogsService.createLog(
      actorUserId,
      'FILE_DOWNLOADED',
      'UploadedFile',
      fileId,
      {
        applicationId,
        originalName: file.originalName,
        mimeType: file.mimeType,
        downloadedAt: new Date().toISOString(),
      },
    );

    return { stream, file };
  }
}
