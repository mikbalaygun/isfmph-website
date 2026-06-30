import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminBoardMembersService } from './board-members.service';

jest.mock('../../common/utils/slug.util', () => ({
  generateSlug: jest.fn((name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, ''),
  ),
  ensureUniqueSlug: jest.fn(),
}));

/**
 * Feature: admin-panel, Property 10: Kurul Üyesi Sıralama Tutarlılığı
 * Validates: Requirements 3.1, 3.5
 *
 * For any kurul üyesi listesi ve yeniden sıralama isteği, sıralama güncelleme
 * işlemi sonrası üyelerin displayOrder değerleri istenen sıraya uymalı ve liste
 * sorgulandığında bu sıraya göre dönmelidir.
 */

// --- Arbitraries ---

/** Generate a list of 1–10 board member IDs with a shuffled reorder request */
const reorderScenarioArb = fc
  .integer({ min: 1, max: 10 })
  .chain((count) => {
    const ids = Array.from({ length: count }, (_, i) => `member-${i}`);
    return fc.shuffledSubarray(ids, { minLength: count, maxLength: count }).map(
      (shuffledIds) => ({
        memberIds: ids,
        reorderItems: shuffledIds.map((id, index) => ({
          id,
          displayOrder: index,
        })),
      }),
    );
  });

// --- Test Suite ---

describe('Property 10: Kurul Üyesi Sıralama Tutarlılığı', () => {
  let service: AdminBoardMembersService;
  let prismaMock: {
    boardMember: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let auditLogsService: { createLog: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      boardMember: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    auditLogsService = { createLog: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminBoardMembersService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditLogsService },
      ],
    }).compile();

    service = module.get<AdminBoardMembersService>(AdminBoardMembersService);
  });

  it('should update displayOrder to match requested order and findAll returns sorted result', async () => {
    const actorId = 'actor-uuid';

    await fc.assert(
      fc.asyncProperty(reorderScenarioArb, async ({ memberIds, reorderItems }) => {
        // Build a lookup of the requested order: id -> displayOrder
        const requestedOrderMap = new Map(
          reorderItems.map((item) => [item.id, item.displayOrder]),
        );

        // Simulate $transaction resolving the individual update promises
        prismaMock.$transaction.mockImplementation(async (updates: Promise<unknown>[]) => {
          return Promise.all(updates);
        });

        // Each boardMember.update call returns the member with the new displayOrder
        prismaMock.boardMember.update.mockImplementation(
          async ({ where, data }: { where: { id: string }; data: { displayOrder: number } }) => ({
            id: where.id,
            displayOrder: data.displayOrder,
          }),
        );

        // After reorder, findAll should return members sorted by displayOrder asc
        const sortedMembers = [...reorderItems]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((item) => ({
            id: item.id,
            fullName: `Member ${item.id}`,
            displayOrder: item.displayOrder,
          }));
        prismaMock.boardMember.findMany.mockResolvedValue(sortedMembers);

        // Step 1: Reorder
        await service.reorder({ items: reorderItems }, actorId);

        // Verify $transaction was called with correct number of updates
        expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
        const transactionArg = prismaMock.$transaction.mock.calls[0][0];
        expect(transactionArg).toHaveLength(reorderItems.length);

        // Verify each update call received the correct displayOrder
        for (const item of reorderItems) {
          expect(prismaMock.boardMember.update).toHaveBeenCalledWith({
            where: { id: item.id },
            data: { displayOrder: item.displayOrder },
          });
        }

        // Step 2: findAll and verify order
        const result = await service.findAll();

        // Verify the list is sorted by displayOrder ascending
        for (let i = 1; i < result.length; i++) {
          expect(result[i].displayOrder).toBeGreaterThanOrEqual(
            result[i - 1].displayOrder,
          );
        }

        // Verify each member's displayOrder matches the requested value
        for (const member of result) {
          const expectedOrder = requestedOrderMap.get(member.id);
          if (expectedOrder !== undefined) {
            expect(member.displayOrder).toBe(expectedOrder);
          }
        }

        // Verify findMany was called with displayOrder asc ordering
        expect(prismaMock.boardMember.findMany).toHaveBeenCalledWith({
          orderBy: { displayOrder: 'asc' },
        });

        // Reset mocks for next iteration
        jest.clearAllMocks();
      }),
      { numRuns: 100 },
    );
  });
});
