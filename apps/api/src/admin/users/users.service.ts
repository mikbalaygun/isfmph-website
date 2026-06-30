import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateRolesDto } from './dto/update-roles.dto';

const BCRYPT_ROUNDS = 12;
const MAX_ACTIVE_USERS = 3;
const FORBIDDEN_ROLE_NAMES = new Set(['SUPER_ADMIN']);

const USER_WITH_ROLES_INCLUDE = {
  userRoles: { include: { role: true } },
} as const;

/** Transaction client — matches the Prisma interactive transaction callback parameter */
type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

function formatUser(user: {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  userRoles: Array<{ role: { name: string } }>;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    isActive: user.isActive,
    roles: user.userRoles.map((ur) => ur.role.name),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function assertAssignableRoles(roleNames: string[] | undefined): void {
  if (!roleNames?.length) return;

  const forbiddenRole = roleNames.find((roleName) =>
    FORBIDDEN_ROLE_NAMES.has(roleName),
  );

  if (forbiddenRole) {
    throw new ForbiddenException(`${forbiddenRole} role cannot be assigned`);
  }
}

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(dto: PaginationDto & { search?: string }) {
    const { page = 1, limit = 20, search } = dto;
    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { fullName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: USER_WITH_ROLES_INCLUDE,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map(formatUser),
      meta: { page, limit, total },
    };
  }

  async create(dto: CreateUserDto, actorUserId: string) {
    const email = dto.email.toLowerCase().trim();
    assertAssignableRoles(dto.roleNames);

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const activeUserCount = await this.prisma.user.count({
      where: { isActive: true },
    });
    if (activeUserCount >= MAX_ACTIVE_USERS) {
      throw new BadRequestException(
        `User limit reached. A maximum of ${MAX_ACTIVE_USERS} active users is allowed.`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.prisma.$transaction(async (tx: TxClient) => {
      const created = await tx.user.create({
        data: { email, passwordHash, fullName: dto.fullName },
      });

      if (dto.roleNames && dto.roleNames.length > 0) {
        const roles = await tx.role.findMany({
          where: { name: { in: dto.roleNames } },
        });

        await tx.userRole.createMany({
          data: roles.map((role: { id: string }) => ({
            userId: created.id,
            roleId: role.id,
          })),
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        include: USER_WITH_ROLES_INCLUDE,
      });
    });

    await this.auditLogsService.createLog(actorUserId, 'USER_CREATED', 'User', user.id, {
      email,
      fullName: dto.fullName,
      roleNames: dto.roleNames,
    });

    return formatUser(user);
  }

  async update(id: string, dto: UpdateUserDto, actorUserId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: { fullName?: string; email?: string } = {};
    if (dto.fullName !== undefined) updateData.fullName = dto.fullName;
    if (dto.email !== undefined) updateData.email = dto.email.toLowerCase().trim();

    const updated = await this.prisma.user.update({
      where: { id },
      data: updateData,
      include: USER_WITH_ROLES_INCLUDE,
    });

    await this.auditLogsService.createLog(actorUserId, 'USER_UPDATED', 'User', id, dto);

    return formatUser(updated);
  }

  async updateRoles(id: string, dto: UpdateRolesDto, actorUserId: string) {
    assertAssignableRoles(dto.roleNames);

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.$transaction(async (tx: TxClient) => {
      await tx.userRole.deleteMany({ where: { userId: id } });

      const roles = await tx.role.findMany({
        where: { name: { in: dto.roleNames } },
      });

      await tx.userRole.createMany({
        data: roles.map((role: { id: string }) => ({
          userId: id,
          roleId: role.id,
        })),
      });

      return tx.user.findUniqueOrThrow({
        where: { id },
        include: USER_WITH_ROLES_INCLUDE,
      });
    });

    await this.auditLogsService.createLog(actorUserId, 'USER_ROLES_UPDATED', 'User', id, {
      roleNames: dto.roleNames,
    });

    return formatUser(updated);
  }

  async resetPassword(
    id: string,
    password: string,
    currentPassword: string,
    actorUserId: string,
  ) {
    const [user, actor] = await Promise.all([
      this.prisma.user.findUnique({ where: { id } }),
      this.prisma.user.findUnique({ where: { id: actorUserId } }),
    ]);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!actor) {
      throw new UnauthorizedException('Unauthorized');
    }

    const actorPasswordValid = await bcrypt.compare(currentPassword, actor.passwordHash);
    if (!actorPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    await this.prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.auditLogsService.createLog(actorUserId, 'USER_PASSWORD_RESET', 'User', id, {
      email: user.email,
    });
  }

  async toggleActive(id: string, actorUserId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      include: USER_WITH_ROLES_INCLUDE,
    });

    await this.auditLogsService.createLog(actorUserId, 'USER_TOGGLED_ACTIVE', 'User', id, {
      isActive: updated.isActive,
    });

    return formatUser(updated);
  }
}
