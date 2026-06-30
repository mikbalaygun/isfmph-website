import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminUsersService } from './users.service';

// --- Fixtures ---

const now = new Date();

const mockUser = {
  id: 'user-uuid-1',
  email: 'john@example.com',
  passwordHash: 'hashed-pw',
  fullName: 'John Doe',
  isActive: true,
  createdAt: now,
  updatedAt: now,
};

const mockUserWithRoles = {
  ...mockUser,
  userRoles: [{ role: { name: 'USER' } }],
};

const mockRoles = [
  { id: 'role-uuid-1', name: 'ADMIN' },
  { id: 'role-uuid-2', name: 'USER' },
];

// --- Mock factories ---

function createPrismaMock() {
  const txProxy = {
    user: {
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    role: { findMany: jest.fn() },
    userRole: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  return {
    user: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    role: { findMany: jest.fn() },
    userRole: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((cb: (tx: typeof txProxy) => Promise<unknown>) => cb(txProxy)),
    _tx: txProxy,
  };
}

type PrismaMock = ReturnType<typeof createPrismaMock>;

describe('AdminUsersService', () => {
  let service: AdminUsersService;
  let prisma: PrismaMock;
  let auditLogsService: { createLog: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    auditLogsService = { createLog: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminUsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditLogsService, useValue: auditLogsService },
      ],
    }).compile();

    service = module.get<AdminUsersService>(AdminUsersService);
  });

  // -------------------------------------------------------
  // findAll
  // -------------------------------------------------------
  describe('findAll', () => {
    it('should return paginated users with meta', async () => {
      prisma.user.findMany.mockResolvedValue([mockUserWithRoles]);
      prisma.user.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          skip: 0,
          take: 20,
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(prisma.user.count).toHaveBeenCalledWith({ where: {} });
      expect(result.meta).toEqual({ page: 1, limit: 20, total: 1 });
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        fullName: mockUser.fullName,
        isActive: mockUser.isActive,
        roles: ['USER'],
        createdAt: now,
        updatedAt: now,
      });
    });

    it('should filter by email or fullName when search is provided', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.user.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 20, search: 'john' });

      const expectedWhere = {
        OR: [
          { email: { contains: 'john', mode: 'insensitive' } },
          { fullName: { contains: 'john', mode: 'insensitive' } },
        ],
      };

      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expectedWhere }),
      );
      expect(prisma.user.count).toHaveBeenCalledWith({ where: expectedWhere });
    });
  });

  // -------------------------------------------------------
  // create
  // -------------------------------------------------------
  describe('create', () => {
    const dto = {
      email: 'New@Example.COM',
      password: 'securepass',
      fullName: 'New User',
      roleNames: ['ADMIN', 'USER'],
    };
    const actorId = 'actor-uuid';

    it('should create user with hashed password, assign roles, and create audit log', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.count.mockResolvedValue(1);

      const createdUser = {
        id: 'new-user-uuid',
        email: 'new@example.com',
        passwordHash: 'bcrypt-hash',
        fullName: 'New User',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };

      const createdUserWithRoles = {
        ...createdUser,
        userRoles: [{ role: { name: 'ADMIN' } }, { role: { name: 'USER' } }],
      };

      prisma._tx.user.create.mockResolvedValue(createdUser);
      prisma._tx.role.findMany.mockResolvedValue(mockRoles);
      prisma._tx.userRole.createMany.mockResolvedValue({ count: 2 });
      prisma._tx.user.findUniqueOrThrow.mockResolvedValue(createdUserWithRoles);

      jest.spyOn(bcrypt, 'hash' as never).mockResolvedValue('bcrypt-hash' as never);

      const result = await service.create(dto, actorId);

      // Email normalized
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'new@example.com' },
      });

      // User created with hashed password
      expect(prisma._tx.user.create).toHaveBeenCalledWith({
        data: {
          email: 'new@example.com',
          passwordHash: 'bcrypt-hash',
          fullName: 'New User',
        },
      });

      // Roles assigned
      expect(prisma._tx.role.findMany).toHaveBeenCalledWith({
        where: { name: { in: ['ADMIN', 'USER'] } },
      });
      expect(prisma._tx.userRole.createMany).toHaveBeenCalledWith({
        data: [
          { userId: 'new-user-uuid', roleId: 'role-uuid-1' },
          { userId: 'new-user-uuid', roleId: 'role-uuid-2' },
        ],
      });

      // Audit log created
      expect(auditLogsService.createLog).toHaveBeenCalledWith(
        actorId,
        'USER_CREATED',
        'User',
        'new-user-uuid',
        { email: 'new@example.com', fullName: 'New User', roleNames: ['ADMIN', 'USER'] },
      );

      // Formatted result
      expect(result).toEqual({
        id: 'new-user-uuid',
        email: 'new@example.com',
        fullName: 'New User',
        isActive: true,
        roles: ['ADMIN', 'USER'],
        createdAt: now,
        updatedAt: now,
      });
    });

    it('should throw ConflictException (409) when email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(service.create(dto, actorId)).rejects.toThrow(ConflictException);
    });

    it('should reject SUPER_ADMIN assignment on create', async () => {
      await expect(
        service.create({ ...dto, roleNames: ['SUPER_ADMIN'] }, actorId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject create when active user limit is reached', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.count.mockResolvedValue(3);

      await expect(service.create(dto, actorId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // -------------------------------------------------------
  // update
  // -------------------------------------------------------
  describe('update', () => {
    const actorId = 'actor-uuid';

    it('should update user and create audit log', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const updatedUserWithRoles = {
        ...mockUser,
        fullName: 'Updated Name',
        userRoles: [{ role: { name: 'USER' } }],
      };
      prisma.user.update.mockResolvedValue(updatedUserWithRoles);

      const dto = { fullName: 'Updated Name' };
      const result = await service.update(mockUser.id, dto, actorId);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { fullName: 'Updated Name' },
        include: { userRoles: { include: { role: true } } },
      });
      expect(auditLogsService.createLog).toHaveBeenCalledWith(
        actorId,
        'USER_UPDATED',
        'User',
        mockUser.id,
        dto,
      );
      expect(result.fullName).toBe('Updated Name');
    });

    it('should throw NotFoundException (404) when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.update('nonexistent-id', { fullName: 'X' }, actorId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // -------------------------------------------------------
  // updateRoles
  // -------------------------------------------------------
  describe('updateRoles', () => {
    const actorId = 'actor-uuid';

    it('should delete old roles, assign new ones, and create audit log', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const updatedUserWithRoles = {
        ...mockUser,
        userRoles: [{ role: { name: 'ADMIN' } }],
      };

      prisma._tx.userRole.deleteMany.mockResolvedValue({ count: 1 });
      prisma._tx.role.findMany.mockResolvedValue([mockRoles[0]]);
      prisma._tx.userRole.createMany.mockResolvedValue({ count: 1 });
      prisma._tx.user.findUniqueOrThrow.mockResolvedValue(updatedUserWithRoles);

      const dto = { roleNames: ['ADMIN'] };
      const result = await service.updateRoles(mockUser.id, dto, actorId);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
      expect(prisma._tx.userRole.deleteMany).toHaveBeenCalledWith({
        where: { userId: mockUser.id },
      });
      expect(prisma._tx.role.findMany).toHaveBeenCalledWith({
        where: { name: { in: ['ADMIN'] } },
      });
      expect(prisma._tx.userRole.createMany).toHaveBeenCalledWith({
        data: [{ userId: mockUser.id, roleId: 'role-uuid-1' }],
      });
      expect(auditLogsService.createLog).toHaveBeenCalledWith(
        actorId,
        'USER_ROLES_UPDATED',
        'User',
        mockUser.id,
        { roleNames: ['ADMIN'] },
      );
      expect(result.roles).toEqual(['ADMIN']);
    });

    it('should reject SUPER_ADMIN assignment on role update', async () => {
      await expect(
        service.updateRoles(mockUser.id, { roleNames: ['SUPER_ADMIN'] }, actorId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException (404) when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateRoles('nonexistent-id', { roleNames: ['ADMIN'] }, actorId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // -------------------------------------------------------
  // resetPassword
  // -------------------------------------------------------
  describe('resetPassword', () => {
    const actorId = 'actor-uuid';

    it('should reset password, revoke sessions, and create audit log', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce({ ...mockUser, id: actorId });
      prisma.user.update.mockResolvedValue({ ...mockUser, passwordHash: 'new-hash' });
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(true as never);
      jest.spyOn(bcrypt, 'hash' as never).mockResolvedValue('new-hash' as never);

      await service.resetPassword(
        mockUser.id,
        'new-password',
        'actor-current-password',
        actorId,
      );

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { passwordHash: 'new-hash' },
      });
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: mockUser.id, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(auditLogsService.createLog).toHaveBeenCalledWith(
        actorId,
        'USER_PASSWORD_RESET',
        'User',
        mockUser.id,
        { email: mockUser.email },
      );
    });

    it('should reject reset when actor current password is invalid', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce({ ...mockUser, id: actorId });
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(false as never);

      await expect(
        service.resetPassword(
          mockUser.id,
          'new-password',
          'wrong-current-password',
          actorId,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockUser);

      await expect(
        service.resetPassword(
          'missing-user',
          'new-password',
          'actor-current-password',
          actorId,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // -------------------------------------------------------
  // toggleActive
  // -------------------------------------------------------
  describe('toggleActive', () => {
    const actorId = 'actor-uuid';

    it('should toggle isActive and create audit log', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser); // isActive: true

      const toggledUser = {
        ...mockUser,
        isActive: false,
        userRoles: [{ role: { name: 'USER' } }],
      };
      prisma.user.update.mockResolvedValue(toggledUser);

      const result = await service.toggleActive(mockUser.id, actorId);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { isActive: false },
        include: { userRoles: { include: { role: true } } },
      });
      expect(auditLogsService.createLog).toHaveBeenCalledWith(
        actorId,
        'USER_TOGGLED_ACTIVE',
        'User',
        mockUser.id,
        { isActive: false },
      );
      expect(result.isActive).toBe(false);
    });

    it('should throw NotFoundException (404) when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.toggleActive('nonexistent-id', actorId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
