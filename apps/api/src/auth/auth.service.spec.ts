import * as crypto from 'crypto';

import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

// --- Helpers ---

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

const mockUser = {
  id: 'user-uuid-1',
  email: 'test@example.com',
  passwordHash: 'hashed-password',
  fullName: 'Test User',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockUserWithRoles = {
  ...mockUser,
  userRoles: [{ role: { name: 'USER' } }],
};

const mockRole = { id: 'role-uuid-1', name: 'USER' };

// --- Mock factories ---

function createPrismaMock() {
  const txProxy = {
    user: { create: jest.fn() },
    role: { findUnique: jest.fn() },
    userRole: { create: jest.fn() },
  };

  return {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    role: { findUnique: jest.fn() },
    userRole: { create: jest.fn() },
    refreshToken: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((cb: (tx: typeof txProxy) => Promise<unknown>) => cb(txProxy)),
    _tx: txProxy,
  };
}

type PrismaMock = ReturnType<typeof createPrismaMock>;

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  let jwtService: { sign: jest.Mock };
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwtService = { sign: jest.fn().mockReturnValue('access-token') };
    configService = {
      get: jest.fn((key: string, defaultVal?: string) => {
        const map: Record<string, string> = {
          JWT_EXPIRES_IN: '15m',
          JWT_REFRESH_EXPIRES_IN: '7d',
        };
        return map[key] ?? defaultVal;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // -------------------------------------------------------
  // register
  // -------------------------------------------------------
  describe('register', () => {
    const dto = { email: 'Test@Example.COM', password: 'password123', fullName: 'Test User' };

    it('should create user with hashed password, assign USER role, and return token pair', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma._tx.user.create.mockResolvedValue(mockUser);
      prisma._tx.role.findUnique.mockResolvedValue(mockRole);
      prisma._tx.userRole.create.mockResolvedValue({});
      prisma.refreshToken.create.mockResolvedValue({});

      jest.spyOn(bcrypt, 'hash' as never).mockResolvedValue('hashed-password' as never);

      const result = await service.register(dto);

      // Email normalized to lowercase
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });

      // User created with hashed password
      expect(prisma._tx.user.create).toHaveBeenCalledWith({
        data: {
          email: 'test@example.com',
          passwordHash: 'hashed-password',
          fullName: 'Test User',
        },
      });

      // USER role assigned
      expect(prisma._tx.role.findUnique).toHaveBeenCalledWith({ where: { name: 'USER' } });
      expect(prisma._tx.userRole.create).toHaveBeenCalledWith({
        data: { userId: mockUser.id, roleId: mockRole.id },
      });

      // Token pair returned
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: mockUser.id, email: 'test@example.com', roles: ['USER'] },
        { expiresIn: '15m' },
      );

      // Refresh token stored
      expect(prisma.refreshToken.create).toHaveBeenCalled();
    });

    it('should throw ConflictException (409) when email already registered', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
    });
  });

  // -------------------------------------------------------
  // login
  // -------------------------------------------------------
  describe('login', () => {
    const dto = { email: 'Test@Example.COM', password: 'password123' };

    it('should return token pair for valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUserWithRoles);
      prisma.refreshToken.create.mockResolvedValue({});
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(true as never);

      const result = await service.login(dto);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        include: { userRoles: { include: { role: true } } },
      });
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedException (401) for invalid password', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUserWithRoles);
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(false as never);

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException (401) when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });
  });

  // -------------------------------------------------------
  // refresh
  // -------------------------------------------------------
  describe('refresh', () => {
    const dto = { refreshToken: 'valid-refresh-token' };

    it('should return new token pair and revoke old token', async () => {
      const tokenHash = hashToken(dto.refreshToken);
      const storedToken = {
        id: 'rt-uuid-1',
        userId: mockUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 86400000), // future
        revokedAt: null,
        createdAt: new Date(),
      };

      prisma.refreshToken.findFirst.mockResolvedValue(storedToken);
      prisma.refreshToken.update.mockResolvedValue({});
      prisma.user.findUniqueOrThrow.mockResolvedValue(mockUserWithRoles);
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.refresh(dto);

      // Old token revoked
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: storedToken.id },
        data: { revokedAt: expect.any(Date) },
      });

      // New token pair returned
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedException (401) for expired token', async () => {
      const tokenHash = hashToken(dto.refreshToken);
      const storedToken = {
        id: 'rt-uuid-2',
        userId: mockUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() - 86400000), // past
        revokedAt: null,
        createdAt: new Date(),
      };

      prisma.refreshToken.findFirst.mockResolvedValue(storedToken);

      await expect(service.refresh(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException (401) for revoked token', async () => {
      const tokenHash = hashToken(dto.refreshToken);
      const storedToken = {
        id: 'rt-uuid-3',
        userId: mockUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: new Date(), // already revoked
        createdAt: new Date(),
      };

      prisma.refreshToken.findFirst.mockResolvedValue(storedToken);

      await expect(service.refresh(dto)).rejects.toThrow(UnauthorizedException);
    });
  });

  // -------------------------------------------------------
  // logout
  // -------------------------------------------------------
  describe('logout', () => {
    it('should revoke the refresh token', async () => {
      const refreshToken = 'some-refresh-token';
      const storedToken = {
        id: 'rt-uuid-4',
        userId: mockUser.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: null,
        createdAt: new Date(),
      };

      prisma.refreshToken.findFirst.mockResolvedValue(storedToken);
      prisma.refreshToken.update.mockResolvedValue({});

      await service.logout(refreshToken, mockUser.id);

      expect(prisma.refreshToken.findFirst).toHaveBeenCalledWith({
        where: { tokenHash: hashToken(refreshToken), userId: mockUser.id },
      });
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: storedToken.id },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  // -------------------------------------------------------
  // changePassword
  // -------------------------------------------------------
  describe('changePassword', () => {
    it('should update password hash and revoke active refresh tokens', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.user.update.mockResolvedValue({});
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(true as never);
      jest.spyOn(bcrypt, 'hash' as never).mockResolvedValue('new-hash' as never);

      await service.changePassword(mockUser.id, {
        currentPassword: 'old-password',
        newPassword: 'new-password',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { passwordHash: 'new-hash' },
      });
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: mockUser.id, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('should reject invalid current password', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(bcrypt, 'compare' as never).mockResolvedValue(false as never);

      await expect(
        service.changePassword(mockUser.id, {
          currentPassword: 'wrong-password',
          newPassword: 'new-password',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // -------------------------------------------------------
  // me
  // -------------------------------------------------------
  describe('me', () => {
    it('should return user profile with roles', async () => {
      prisma.user.findUniqueOrThrow.mockResolvedValue(mockUserWithRoles);

      const result = await service.me(mockUser.id);

      expect(prisma.user.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        include: { userRoles: { include: { role: true } } },
      });
      expect(result).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        fullName: mockUser.fullName,
        isActive: mockUser.isActive,
        roles: ['USER'],
        createdAt: mockUser.createdAt,
      });
    });
  });
});
