import { Injectable, NotFoundException } from '@nestjs/common';
import { ReadStream } from 'fs';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { FileUploadService } from '../../common/services/file-upload.service';
import { UploadedFile } from '@prisma/client';
import { sanitizeRichText } from '../../common/utils/html-sanitizer.util';

const GUIDELINE_ENTITY_TYPE = 'MEDICAL_GUIDELINE';

@Injectable()
export class PublicGuidelinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: PaginationDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const where = { publishedAt: { not: null } };

    const [data, total] = await Promise.all([
      this.prisma.medicalGuideline.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.medicalGuideline.count({ where }),
    ]);

    return {
      data: data.map((guideline) => ({
        ...guideline,
        content: sanitizeRichText(guideline.content),
      })),
      meta: { page, limit, total },
    };
  }

  async findBySlug(slug: string) {
    const guideline = await this.prisma.medicalGuideline.findUnique({
      where: { slug },
    });

    if (!guideline || !guideline.publishedAt) {
      throw new NotFoundException('Guideline not found');
    }

    const file = await this.getPdfFile(guideline.id);

    return {
      ...guideline,
      content: sanitizeRichText(guideline.content),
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
   * Resolves the downloadable PDF stream for a guideline by slug.
   */
  async getPdfStream(
    slug: string,
  ): Promise<{ stream: ReadStream; file: UploadedFile }> {
    const guideline = await this.prisma.medicalGuideline.findUnique({
      where: { slug },
    });

    if (!guideline || !guideline.publishedAt) {
      throw new NotFoundException('Guideline not found');
    }

    const file = await this.getPdfFile(guideline.id);
    if (!file) {
      throw new NotFoundException('This guideline has no attached PDF');
    }

    return this.fileUploadService.getFileStream(file.id);
  }

  private async getPdfFile(
    guidelineId: string,
  ): Promise<UploadedFile | undefined> {
    const files = await this.fileUploadService.getFilesByEntity(
      GUIDELINE_ENTITY_TYPE,
      guidelineId,
    );
    return files[0];
  }
}
