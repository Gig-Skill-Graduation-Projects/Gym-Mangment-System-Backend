import type { PrismaClient } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const hashMock = vi.hoisted(() => vi.fn(async (plain: string, rounds: number) => `hashed:${rounds}:${plain}`));

vi.hoisted(() => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'a'.repeat(32);
  process.env.JWT_REFRESH_SECRET = 'b'.repeat(32);
  process.env.BCRYPT_ROUNDS = '11';
});

vi.mock('bcrypt', () => ({
  default: { hash: hashMock },
  hash: hashMock,
}));

import { seedDatabase } from '../prisma/seed';

type RecordMap = Map<string, Record<string, unknown>>;

function createMockPrisma() {
  let seq = 0;
  const stores = {
    users: new Map<string, Record<string, unknown>>(),
    trainerProfiles: new Map<string, Record<string, unknown>>(),
    memberProfiles: new Map<string, Record<string, unknown>>(),
    plans: new Map<string, Record<string, unknown>>(),
    subscriptions: new Map<string, Record<string, unknown>>(),
    freezes: new Map<string, Record<string, unknown>>(),
    payments: new Map<string, Record<string, unknown>>(),
    attendance: new Map<string, Record<string, unknown>>(),
  };

  function makeUpsert(store: RecordMap, keyField: string, idPrefix: string) {
    return vi.fn(
      async ({
        where,
        update,
        create,
      }: {
        where: Record<string, string>;
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = where[keyField];
        const existing = store.get(key);
        if (existing) {
          const updated = { ...existing, ...update };
          store.set(key, updated);
          return updated;
        }
        const record: Record<string, unknown> = {
          id: (create.id as string | undefined) ?? `${idPrefix}-${++seq}`,
          ...create,
        };
        store.set(key, record);
        return record;
      },
    );
  }

  const client = {
    user: { upsert: makeUpsert(stores.users, 'email', 'user') },
    trainerProfile: { upsert: makeUpsert(stores.trainerProfiles, 'userId', 'trainer') },
    memberProfile: { upsert: makeUpsert(stores.memberProfiles, 'userId', 'member') },
    plan: { upsert: makeUpsert(stores.plans, 'name', 'plan') },
    subscription: { upsert: makeUpsert(stores.subscriptions, 'id', 'sub') },
    freeze: { upsert: makeUpsert(stores.freezes, 'id', 'freeze') },
    payment: { upsert: makeUpsert(stores.payments, 'invoiceNumber', 'payment') },
    attendance: { upsert: makeUpsert(stores.attendance, 'id', 'att') },
  } as unknown as PrismaClient;

  return { client, stores };
}

describe('seedDatabase', () => {
  beforeEach(() => {
    hashMock.mockClear();
  });

  it('seeds expected staff, trainers, plans, members, subscriptions, freezes, payments, and attendance', async () => {
    const { client, stores } = createMockPrisma();

    const summary = await seedDatabase(client);

    expect(summary).toEqual({
      users: 10,
      trainerProfiles: 2,
      memberProfiles: 6,
      plans: 4,
      subscriptions: 7,
      freezes: 1,
      payments: 7,
      attendance: 6,
    });

    expect(stores.users.size).toBe(10);
    expect(stores.trainerProfiles.size).toBe(2);
    expect(stores.memberProfiles.size).toBe(6);
    expect(stores.plans.size).toBe(4);
    expect(stores.subscriptions.size).toBe(7);
    expect(stores.freezes.size).toBe(1);
    expect(stores.payments.size).toBe(7);
    expect(stores.attendance.size).toBe(6);

    const mustChangeUsers = Array.from(stores.users.values())
      .filter((u) => u.mustChangePassword === true)
      .map((u) => u.email);
    expect(mustChangeUsers).toEqual(['member.new@forma.local']);
  });

  it('uses env.BCRYPT_ROUNDS instead of hardcoded rounds', async () => {
    const { client } = createMockPrisma();

    await seedDatabase(client);

    expect(hashMock).toHaveBeenCalledTimes(5);
    for (const [, rounds] of hashMock.mock.calls) {
      expect(rounds).toBe(11);
    }
  });

  it('is idempotent when re-run multiple times', async () => {
    const { client, stores } = createMockPrisma();

    await seedDatabase(client);
    await seedDatabase(client);

    expect(stores.users.size).toBe(10);
    expect(stores.trainerProfiles.size).toBe(2);
    expect(stores.memberProfiles.size).toBe(6);
    expect(stores.plans.size).toBe(4);
    expect(stores.subscriptions.size).toBe(7);
    expect(stores.freezes.size).toBe(1);
    expect(stores.payments.size).toBe(7);
    expect(stores.attendance.size).toBe(6);
  });
});
