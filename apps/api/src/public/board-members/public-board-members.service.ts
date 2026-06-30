import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PublicBoardMembersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.boardMember.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const member = await this.prisma.boardMember.findUnique({
      where: { slug },
    });

    if (!member || !member.isActive) {
      throw new NotFoundException('Board member not found');
    }

    return member;
  }
}
