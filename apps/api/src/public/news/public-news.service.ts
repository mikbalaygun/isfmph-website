import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { sanitizeRichText } from '../../common/utils/html-sanitizer.util';

@Injectable()
export class PublicNewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(dto: PaginationDto) {
    const { page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const where = { isPublished: true };

    const [data, total] = await Promise.all([
      this.prisma.newsArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.newsArticle.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }

  async findBySlug(slug: string) {
    const article = await this.prisma.newsArticle.findUnique({
      where: { slug },
    });

    if (!article || !article.isPublished) {
      throw new NotFoundException('News article not found');
    }

    return {
      ...article,
      content: sanitizeRichText(article.content),
    };
  }
}
