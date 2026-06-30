import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateBoardMemberDto } from './dto/create-board-member.dto';
import { UpdateBoardMemberDto } from './dto/update-board-member.dto';
import { ReorderBoardMembersDto } from './dto/reorder-board-members.dto';
import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';

@Injectable()
export class AdminBoardMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll() {
    return this.prisma.boardMember.findMany({
      orderBy: { displayOrder: 'asc' },
    });
  }

  async findOne(id: string) {
    const member = await this.prisma.boardMember.findUnique({ where: { id } });
    if (!member) {
      throw new NotFoundException('Board member not found');
    }
    return member;
  }

  async create(dto: CreateBoardMemberDto, actorUserId: string) {
    const slug = await ensureUniqueSlug(
      generateSlug(dto.fullName),
      async (s) => !!(await this.prisma.boardMember.findUnique({ where: { slug: s } })),
    );

    const member = await this.prisma.boardMember.create({
      data: {
        fullName: dto.fullName,
        title: dto.title,
        position: dto.position,
        slug,
        shortCv: dto.shortCv,
        photoPath: dto.photoPath,
        orcidId: dto.orcidId,
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'BOARD_MEMBER_CREATED',
      'BoardMember',
      member.id,
      { fullName: dto.fullName, slug },
    );

    return member;
  }

  async update(id: string, dto: UpdateBoardMemberDto, actorUserId: string) {
    const existing = await this.prisma.boardMember.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Board member not found');
    }

    const data: Record<string, unknown> = { ...dto };

    if (dto.fullName && dto.fullName !== existing.fullName) {
      data.slug = await ensureUniqueSlug(
        generateSlug(dto.fullName),
        async (s) => !!(await this.prisma.boardMember.findUnique({ where: { slug: s } })),
      );
    }

    const member = await this.prisma.boardMember.update({
      where: { id },
      data,
    });

    await this.auditLogsService.createLog(
      actorUserId,
      'BOARD_MEMBER_UPDATED',
      'BoardMember',
      member.id,
      dto,
    );

    return member;
  }

  async remove(id: string, actorUserId: string) {
    const existing = await this.prisma.boardMember.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Board member not found');
    }

    await this.prisma.boardMember.delete({ where: { id } });

    await this.auditLogsService.createLog(
      actorUserId,
      'BOARD_MEMBER_DELETED',
      'BoardMember',
      id,
      { fullName: existing.fullName },
    );
  }

  async reorder(dto: ReorderBoardMembersDto, actorUserId: string) {
    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.boardMember.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );

    await this.auditLogsService.createLog(
      actorUserId,
      'BOARD_MEMBERS_REORDERED',
      'BoardMember',
      null,
      { items: dto.items },
    );
  }
}
