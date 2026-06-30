import { Injectable, NotFoundException } from '@nestjs/common';
import { ReadStream } from 'fs';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { FileUploadService } from '../../common/services/file-upload.service';
import { UploadedFile } from '@prisma/client';
import { sanitizeRichText } from '../../common/utils/html-sanitizer.util';

const PROJECT_ENTITY_TYPE = 'SCIENTIFIC_PROJECT';

@Injectable()
export class PublicProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: PaginationDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const where = { publishedAt: { not: null } };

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
      data: data.map((project) => ({
        ...project,
        content: sanitizeRichText(project.content),
      })),
      meta: { page, limit, total },
    };
  }

  async findBySlug(slug: string) {
    const project = await this.prisma.scientificProject.findUnique({
      where: { slug },
    });

    if (!project || !project.publishedAt) {
      throw new NotFoundException('Project not found');
    }

    const file = await this.getPdfFile(project.id);

    return {
      ...project,
      content: sanitizeRichText(project.content),
      pdf: file
        ? {
            id: file.id,
            originalName: file.originalName,
            sizeBytes: file.sizeBytes,
          }
        : null,
    };
  }

  /**
   * Resolves the downloadable PDF stream for a project by slug.
   */
  async getPdfStream(
    slug: string,
  ): Promise<{ stream: ReadStream; file: UploadedFile }> {
    const project = await this.prisma.scientificProject.findUnique({
      where: { slug },
    });

    if (!project || !project.publishedAt) {
      throw new NotFoundException('Project not found');
    }

    const file = await this.getPdfFile(project.id);
    if (!file) {
      throw new NotFoundException('This project has no attached PDF');
    }

    return this.fileUploadService.getFileStream(file.id);
  }

  private async getPdfFile(
    projectId: string,
  ): Promise<UploadedFile | undefined> {
    const files = await this.fileUploadService.getFilesByEntity(
      PROJECT_ENTITY_TYPE,
      projectId,
    );
    return files[0];
  }
}
