import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { FileStorageService } from '../../common/services/file-storage.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { FilterProjectDto } from './dto/filter-project.dto';
import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';
import { sanitizeOptionalRichText, sanitizeRichText } from '../../common/utils/html-sanitizer.util';

export const PROJECT_ENTITY_TYPE = 'SCIENTIFIC_PROJECT';

@Injectable()
export class AdminProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly fileUploadService: FileUploadService,
    private readonly fileStorageService: FileStorageService,
  ) {}

  async findAll(dto: FilterProjectDto) {
    const { page = 1, limit = 20, status } = dto;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    const [data, total] = await Promise.all([
      this.prisma.scientificProject.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.scientificProject.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }

  async findOne(id: string) {
    const project = await this.prisma.scientificProject.findUnique({
      where: { id },
    });
    if (!project) {
      throw new NotFoundException('Scientific project not found');
    }
    return { ...project, pdf: await this.getPdfMetadata(id) };
  }

  async create(dto: CreateProjectDto, actorUserId: string) {
    const slug = await ensureUniqueSlug(
      generateSlug(dto.title),
      async (s) =>
        !!(await this.prisma.scientificProject.findUnique({
          where: { slug: s },
        })),
    );

    const project = await this.prisma.scientificProject.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        content: sanitizeRichText(dto.content),
        status: dto.status,
        coverImagePath: dto.coverImagePath,
        publishedAt: dto.isPublished ? new Date() : null,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'PROJECT_CREATED',
      'ScientificProject',
      project.id,
      { title: dto.title, slug },
    );

    return { ...project, pdf: null };
  }

  async update(id: string, dto: UpdateProjectDto, actorUserId: string) {
    const existing = await this.prisma.scientificProject.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Scientific project not found');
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
          !!(await this.prisma.scientificProject.findUnique({
            where: { slug: s },
          })),
      );
    }

    if (dto.isPublished === true && !existing.publishedAt) {
      data.publishedAt = new Date();
    }

    const project = await this.prisma.scientificProject.update({
      where: { id },
      data,
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'PROJECT_UPDATED',
      'ScientificProject',
      project.id,
      { title: dto.title, status: dto.status, isPublished: dto.isPublished },
    );

    return { ...project, pdf: await this.getPdfMetadata(id) };
  }

  async remove(id: string, actorUserId: string) {
    const existing = await this.prisma.scientificProject.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Scientific project not found');
    }

    await this.deleteExistingPdf(id);
    await this.prisma.scientificProject.delete({ where: { id } });

    await this.auditLogsService.createLog(
      actorUserId,
      'PROJECT_DELETED',
      'ScientificProject',
      id,
      { title: existing.title },
    );
  }

  /**
   * Uploads (or replaces) the PDF attached to a project.
   */
  async uploadPdf(
    id: string,
    file: Express.Multer.File | undefined,
    actorUserId: string,
  ) {
    const project = await this.prisma.scientificProject.findUnique({
      where: { id },
    });
    if (!project) {
      throw new NotFoundException('Scientific project not found');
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
      PROJECT_ENTITY_TYPE,
      id,
    );

    await this.auditLogsService.createLog(
      actorUserId,
      'PROJECT_PDF_UPLOADED',
      'ScientificProject',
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
   * Removes the PDF attached to a project (if any).
   */
  async removePdf(id: string, actorUserId: string) {
    const project = await this.prisma.scientificProject.findUnique({
      where: { id },
    });
    if (!project) {
      throw new NotFoundException('Scientific project not found');
    }

    await this.deleteExistingPdf(id);

    await this.auditLogsService.createLog(
      actorUserId,
      'PROJECT_PDF_REMOVED',
      'ScientificProject',
      id,
      {},
    );
  }

  private async getPdfMetadata(projectId: string) {
    const files = await this.fileUploadService.getFilesByEntity(
      PROJECT_ENTITY_TYPE,
      projectId,
    );
    const file = files[0];
    if (!file) return null;
    return {
      id: file.id,
      originalName: file.originalName,
      sizeBytes: file.sizeBytes,
    };
  }

  private async deleteExistingPdf(projectId: string): Promise<void> {
    const files = await this.fileUploadService.getFilesByEntity(
      PROJECT_ENTITY_TYPE,
      projectId,
    );

    for (const file of files) {
      await this.fileStorageService.deleteFile(file.storagePath);
    }

    if (files.length > 0) {
      await this.prisma.uploadedFile.deleteMany({
        where: { entityType: PROJECT_ENTITY_TYPE, entityId: projectId },
      });
    }
  }
}
