import { Injectable, NotFoundException } from '@nestjs/common';
import { ReadStream } from 'fs';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { FileUploadService } from '../../common/services/file-upload.service';
import { UploadedFile } from '@prisma/client';
import { sanitizeRichText } from '../../common/utils/html-sanitizer.util';

const MEDICINE_ENTITY_TYPE = 'MEDICINE_ARTICLE';

@Injectable()
export class PublicMedicineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: PaginationDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const where = { publishedAt: { not: null } };

    const [data, total] = await Promise.all([
      this.prisma.medicineArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.medicineArticle.count({ where }),
    ]);

    return {
      data: data.map((article) => ({
        ...article,
        content: sanitizeRichText(article.content),
      })),
      meta: { page, limit, total },
    };
  }

  async findBySlug(slug: string) {
    const article = await this.prisma.medicineArticle.findUnique({
      where: { slug },
    });

    if (!article || !article.publishedAt) {
      throw new NotFoundException('Medicine article not found');
    }

    const file = await this.getPdfFile(article.id);

    return {
      ...article,
      content: sanitizeRichText(article.content),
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
   * Resolves the downloadable PDF stream for a medicine article by slug.
   */
  async getPdfStream(
    slug: string,
  ): Promise<{ stream: ReadStream; file: UploadedFile }> {
    const article = await this.prisma.medicineArticle.findUnique({
      where: { slug },
    });

    if (!article || !article.publishedAt) {
      throw new NotFoundException('Medicine article not found');
    }

    const file = await this.getPdfFile(article.id);
    if (!file) {
      throw new NotFoundException('This article has no attached PDF');
    }

    return this.fileUploadService.getFileStream(file.id);
  }

  private async getPdfFile(
    articleId: string,
  ): Promise<UploadedFile | undefined> {
    const files = await this.fileUploadService.getFilesByEntity(
      MEDICINE_ENTITY_TYPE,
      articleId,
    );
    return files[0];
  }
}
