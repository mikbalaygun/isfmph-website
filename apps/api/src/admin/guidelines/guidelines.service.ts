import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FileStorageService } from '../../common/services/file-storage.service';
import { CreateGuidelineDto } from './dto/create-guideline.dto';
import { UpdateGuidelineDto } from './dto/update-guideline.dto';
import { FilterGuidelineDto } from './dto/filter-guideline.dto';
import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';
import { sanitizeOptionalRichText, sanitizeRichText } from '../../common/utils/html-sanitizer.util';

export const GUIDELINE_ENTITY_TYPE = 'MEDICAL_GUIDELINE';

@Injectable()
export class AdminGuidelinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly fileUploadService: FileUploadService,
    private readonly fileStorageService: FileStorageService,
  ) {}

  async findAll(dto: FilterGuidelineDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.medicalGuideline.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.medicalGuideline.count(),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }

  async findOne(id: string) {
    const guideline = await this.prisma.medicalGuideline.findUnique({
      where: { id },
    });
    if (!guideline) {
      throw new NotFoundException('Medical guideline not found');
    }
    return { ...guideline, pdf: await this.getPdfMetadata(id) };
  }

  async create(dto: CreateGuidelineDto, actorUserId: string) {
    const slug = await ensureUniqueSlug(
      generateSlug(dto.title),
      async (s) =>
        !!(await this.prisma.medicalGuideline.findUnique({
          where: { slug: s },
        })),
    );

    const guideline = await this.prisma.medicalGuideline.create({
      data: {
        title: dto.title,
        slug,
        content: sanitizeRichText(dto.content),
        publishedAt: dto.isPublished ? new Date() : null,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'GUIDELINE_CREATED',
      'MedicalGuideline',
      guideline.id,
      { title: dto.title, slug },
    );

    return { ...guideline, pdf: null };
  }

  async update(id: string, dto: UpdateGuidelineDto, actorUserId: string) {
    const existing = await this.prisma.medicalGuideline.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Medical guideline not found');
    }

    const data: Record<string, unknown> = {
      ...dto,
      content: sanitizeOptionalRichText(dto.content),
    };

    // Remove isPublished from data since it's not a Prisma field
    delete data.isPublished;

    if (dto.title && dto.title !== existing.title) {
      data.slug = await ensureUniqueSlug(
        generateSlug(dto.title),
        async (s) =>
          !!(await this.prisma.medicalGuideline.findUnique({
            where: { slug: s },
          })),
      );
    }

    if (dto.isPublished === true && !existing.publishedAt) {
      data.publishedAt = new Date();
    }

    const guideline = await this.prisma.medicalGuideline.update({
      where: { id },
      data,
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'GUIDELINE_UPDATED',
      'MedicalGuideline',
      guideline.id,
      { title: dto.title, isPublished: dto.isPublished },
    );

    return { ...guideline, pdf: await this.getPdfMetadata(id) };
  }

  async remove(id: string, actorUserId: string) {
    const existing = await this.prisma.medicalGuideline.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Medical guideline not found');
    }

    await this.deleteExistingPdf(id);
    await this.prisma.medicalGuideline.delete({ where: { id } });

    await this.auditLogsService.createLog(
      actorUserId,
      'GUIDELINE_DELETED',
      'MedicalGuideline',
      id,
      { title: existing.title },
    );
  }

  /**
   * Uploads (or replaces) the PDF attached to a guideline.
   */
  async uploadPdf(
    id: string,
    file: Express.Multer.File | undefined,
    actorUserId: string,
  ) {
    const guideline = await this.prisma.medicalGuideline.findUnique({
      where: { id },
    });
    if (!guideline) {
      throw new NotFoundException('Medical guideline not found');
    }

    if (!file) {
      throw new BadRequestException('A PDF file is required');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed');
    }

    const uploaded = await this.fileUploadService.replaceSingleFileForEntity(
      file,
      actorUserId,
      GUIDELINE_ENTITY_TYPE,
      id,
    );

    await this.auditLogsService.createLog(
      actorUserId,
      'GUIDELINE_PDF_UPLOADED',
      'MedicalGuideline',
      id,
      { originalName: uploaded.originalName },
    );

    return {
      id: uploaded.id,
      originalName: uploaded.originalName,
      sizeBytes: uploaded.sizeBytes,
    };
  }

  /**
   * Removes the PDF attached to a guideline (if any).
   */
  async removePdf(id: string, actorUserId: string) {
    const guideline = await this.prisma.medicalGuideline.findUnique({
      where: { id },
    });
    if (!guideline) {
      throw new NotFoundException('Medical guideline not found');
    }

    await this.deleteExistingPdf(id);

    await this.auditLogsService.createLog(
      actorUserId,
      'GUIDELINE_PDF_REMOVED',
      'MedicalGuideline',
      id,
      {},
    );
  }

  private async getPdfMetadata(guidelineId: string) {
    const files = await this.fileUploadService.getFilesByEntity(
      GUIDELINE_ENTITY_TYPE,
      guidelineId,
    );
    const file = files[0];
    if (!file) return null;
    return {
      id: file.id,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes,
    };
  }

  private async deleteExistingPdf(guidelineId: string): Promise<void> {
    const files = await this.fileUploadService.getFilesByEntity(
      GUIDELINE_ENTITY_TYPE,
      guidelineId,
    );

    for (const file of files) {
      await this.fileStorageService.deleteFile(file.storagePath);
    }

    if (files.length > 0) {
      await this.prisma.uploadedFile.deleteMany({
        where: { entityType: GUIDELINE_ENTITY_TYPE, entityId: guidelineId },
      });
    }
  }
}
