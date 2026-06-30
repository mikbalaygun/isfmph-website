import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FileStorageService } from '../../common/services/file-storage.service';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { FilterMedicineDto } from './dto/filter-medicine.dto';
import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';
import { sanitizeOptionalRichText, sanitizeRichText } from '../../common/utils/html-sanitizer.util';

export const MEDICINE_ENTITY_TYPE = 'MEDICINE_ARTICLE';

@Injectable()
export class AdminMedicineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly fileUploadService: FileUploadService,
    private readonly fileStorageService: FileStorageService,
  ) {}

  async findAll(dto: FilterMedicineDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.medicineArticle.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.medicineArticle.count(),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }

  async findOne(id: string) {
    const article = await this.prisma.medicineArticle.findUnique({
      where: { id },
    });
    if (!article) {
      throw new NotFoundException('Medicine article not found');
    }
    return { ...article, pdf: await this.getPdfMetadata(id) };
  }

  async create(dto: CreateMedicineDto, actorUserId: string) {
    const slug = await ensureUniqueSlug(
      generateSlug(dto.title),
      async (s) =>
        !!(await this.prisma.medicineArticle.findUnique({ where: { slug: s } })),
    );

    const article = await this.prisma.medicineArticle.create({
      data: {
        title: dto.title,
        slug,
        summary: dto.summary,
        content: sanitizeRichText(dto.content),
        publishedAt: dto.isPublished ? new Date() : null,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'MEDICINE_CREATED',
      'MedicineArticle',
      article.id,
      { title: dto.title, slug },
    );

    return { ...article, pdf: null };
  }

  async update(id: string, dto: UpdateMedicineDto, actorUserId: string) {
    const existing = await this.prisma.medicineArticle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Medicine article not found');
    }

    const data: Record<string, unknown> = {
      ...dto,
      content: sanitizeOptionalRichText(dto.content),
    };
    delete data.isPublished;

    if (dto.title && dto.title !== existing.title) {
      data.slug = await ensureUniqueSlug(
        generateSlug(dto.title),
        async (s) =>
          !!(await this.prisma.medicineArticle.findUnique({
            where: { slug: s },
          })),
      );
    }

    if (dto.isPublished === true && !existing.publishedAt) {
      data.publishedAt = new Date();
    }

    const article = await this.prisma.medicineArticle.update({
      where: { id },
      data,
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'MEDICINE_UPDATED',
      'MedicineArticle',
      article.id,
      { title: dto.title, isPublished: dto.isPublished },
    );

    return { ...article, pdf: await this.getPdfMetadata(id) };
  }

  async remove(id: string, actorUserId: string) {
    const existing = await this.prisma.medicineArticle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Medicine article not found');
    }

    await this.deleteExistingPdf(id);
    await this.prisma.medicineArticle.delete({ where: { id } });

    await this.auditLogsService.createLog(
      actorUserId,
      'MEDICINE_DELETED',
      'MedicineArticle',
      id,
      { title: existing.title },
    );
  }

  /**
   * Uploads (or replaces) the PDF attached to a medicine article.
   */
  async uploadPdf(
    id: string,
    file: Express.Multer.File | undefined,
    actorUserId: string,
  ) {
    const article = await this.prisma.medicineArticle.findUnique({
      where: { id },
    });
    if (!article) {
      throw new NotFoundException('Medicine article not found');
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
      MEDICINE_ENTITY_TYPE,
      id,
    );

    await this.auditLogsService.createLog(
      actorUserId,
      'MEDICINE_PDF_UPLOADED',
      'MedicineArticle',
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
   * Removes the PDF attached to a medicine article (if any).
   */
  async removePdf(id: string, actorUserId: string) {
    const article = await this.prisma.medicineArticle.findUnique({
      where: { id },
    });
    if (!article) {
      throw new NotFoundException('Medicine article not found');
    }

    await this.deleteExistingPdf(id);

    await this.auditLogsService.createLog(
      actorUserId,
      'MEDICINE_PDF_REMOVED',
      'MedicineArticle',
      id,
      {},
    );
  }

  private async getPdfMetadata(articleId: string) {
    const files = await this.fileUploadService.getFilesByEntity(
      MEDICINE_ENTITY_TYPE,
      articleId,
    );
    const file = files[0];
    if (!file) return null;
    return {
      id: file.id,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes,
    };
  }

  private async deleteExistingPdf(articleId: string): Promise<void> {
    const files = await this.fileUploadService.getFilesByEntity(
      MEDICINE_ENTITY_TYPE,
      articleId,
    );

    for (const file of files) {
      await this.fileStorageService.deleteFile(file.storagePath);
    }

    if (files.length > 0) {
      await this.prisma.uploadedFile.deleteMany({
        where: { entityType: MEDICINE_ENTITY_TYPE, entityId: articleId },
      });
    }
  }
}
