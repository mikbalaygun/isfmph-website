import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { FilterNewsDto } from './dto/filter-news.dto';
import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';
import { sanitizeOptionalRichText, sanitizeRichText } from '../../common/utils/html-sanitizer.util';

@Injectable()
export class AdminNewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(dto: FilterNewsDto) {
    const { page = 1, limit = 20, search, isPublished } = dto;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    if (isPublished !== undefined) {
      where.isPublished = isPublished;
    }

    const [data, total] = await Promise.all([
      this.prisma.newsArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.newsArticle.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total },
    };
  }

  async findOne(id: string) {
    const article = await this.prisma.newsArticle.findUnique({ where: { id } });
    if (!article) {
      throw new NotFoundException('News article not found');
    }
    return article;
  }

  async create(dto: CreateNewsDto, actorUserId: string) {
    const slug = await ensureUniqueSlug(
      generateSlug(dto.title),
      async (s) => !!(await this.prisma.newsArticle.findUnique({ where: { slug: s } })),
    );

    const article = await this.prisma.newsArticle.create({
      data: {
        title: dto.title,
        slug,
        excerpt: dto.excerpt,
        content: sanitizeRichText(dto.content),
        coverImagePath: dto.coverImagePath,
        isPublished: dto.isPublished ?? false,
        publishedAt: dto.isPublished ? new Date() : null,
        authorId: actorUserId,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'NEWS_CREATED',
      'NewsArticle',
      article.id,
      { title: dto.title, slug },
    );

    return article;
  }

  async update(id: string, dto: UpdateNewsDto, actorUserId: string) {
    const existing = await this.prisma.newsArticle.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('News article not found');
    }

    const data: Record<string, unknown> = {
      ...dto,
      content: sanitizeOptionalRichText(dto.content),
    };

    if (dto.title && dto.title !== existing.title) {
      data.slug = await ensureUniqueSlug(
        generateSlug(dto.title),
        async (s) => !!(await this.prisma.newsArticle.findUnique({ where: { slug: s } })),
      );
    }

    if (dto.isPublished === true && !existing.publishedAt) {
      data.publishedAt = new Date();
    }

    const article = await this.prisma.newsArticle.update({
      where: { id },
      data,
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'NEWS_UPDATED',
      'NewsArticle',
      article.id,
      { title: dto.title, isPublished: dto.isPublished },
    );

    return article;
  }

  async remove(id: string, actorUserId: string) {
    const existing = await this.prisma.newsArticle.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('News article not found');
    }

    await this.prisma.newsArticle.delete({ where: { id } });

    await this.auditLogsService.createLog(
      actorUserId,
      'NEWS_DELETED',
      'NewsArticle',
      id,
      { title: existing.title },
    );
  }
}
