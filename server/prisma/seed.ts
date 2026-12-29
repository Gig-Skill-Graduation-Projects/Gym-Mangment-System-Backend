import { CheckInMethod, Gender, PaymentMethod, PrismaClient, Role, SubscriptionStatus } from '@prisma/client';
import bcrypt from 'bcrypt';
import { env } from '../src/config/env';

export interface SeedSummary {
  users: number;
  trainerProfiles: number;
  memberProfiles: number;
  plans: number;
  subscriptions: number;
  freezes: number;
  payments: number;
  attendance: number;
}

const IDS = {
  subActiveCurrent: '00000000-0000-4000-8000-000000000101',
  subExpiring: '00000000-0000-4000-8000-000000000102',
  subBasic: '00000000-0000-4000-8000-000000000103',
  subFrozen: '00000000-0000-4000-8000-000000000104',
  subExpiredCurrent: '00000000-0000-4000-8000-000000000105',
  subActivePrevious: '00000000-0000-4000-8000-000000000106',
  subExpiredPrevious: '00000000-0000-4000-8000-000000000107',
  freezeActive: '00000000-0000-4000-8000-000000000201',
  attendanceActiveToday: '00000000-0000-4000-8000-000000000301',
  attendanceActiveMinus2: '00000000-0000-4000-8000-000000000302',
  attendanceActiveMinus5: '00000000-0000-4000-8000-000000000303',
  attendanceExpiringToday: '00000000-0000-4000-8000-000000000304',
  attendanceExpiringMinus3: '00000000-0000-4000-8000-000000000305',
  attendanceBasicMinus1: '00000000-0000-4000-8000-000000000306',
} as const;

function utcDateOffset(daysOffset: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset));
}

function utcTimestampOffset(daysOffset: number, hoursOffset = 0): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset, hoursOffset, 0, 0));
}

async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_ROUNDS);
}

export async function seedDatabase(prisma: PrismaClient): Promise<SeedSummary> {
  const [adminHash, receptionHash, trainerHash, memberHash, tempMemberHash] = await Promise.all([
    hashPassword('Admin@123'),
    hashPassword('Reception@123'),
    hashPassword('Trainer@123'),
    hashPassword('Member@123'),
    hashPassword('Temp@1234'),
  ]);

  // 1. Staff Users (Admin & Receptionist)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@forma.local' },
    update: {
      fullName: 'Omar Admin',
      phone: '+201000000001',
      role: Role.ADMIN,
      isActive: true,
      mustChangePassword: false,
      passwordHash: adminHash,
    },
    create: {
      email: 'admin@forma.local',
      passwordHash: adminHash,
      fullName: 'Omar Admin',
      phone: '+201000000001',
      role: Role.ADMIN,
      isActive: true,
      mustChangePassword: false,
    },
  });

  const reception = await prisma.user.upsert({
    where: { email: 'reception@forma.local' },
    update: {
      fullName: 'Nour Reception',
      phone: '+201000000002',
      role: Role.RECEPTIONIST,
      isActive: true,
      mustChangePassword: false,
      passwordHash: receptionHash,
    },
    create: {
      email: 'reception@forma.local',
      passwordHash: receptionHash,
      fullName: 'Nour Reception',
      phone: '+201000000002',
      role: Role.RECEPTIONIST,
      isActive: true,
      mustChangePassword: false,
    },
  });

  // 2. Trainers & TrainerProfiles
  const trainerSeeds = [
    {
      email: 'trainer.sara@forma.local',
      fullName: 'Sara Hassan',
      phone: '+201000000010',
      specialty: 'HIIT & Cardio',
      bio: 'Certified HIIT and endurance coach with 6 years of experience.',
    },
    {
      email: 'trainer.karim@forma.local',
      fullName: 'Karim Adel',
      phone: '+201000000011',
      specialty: 'Strength & Conditioning',
      bio: 'Strength specialist focused on progressive overload and injury prevention.',
    },
  ];

  const trainerProfiles = [];
  for (const t of trainerSeeds) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {
        fullName: t.fullName,
        phone: t.phone,
        role: Role.TRAINER,
        isActive: true,
        mustChangePassword: false,
        passwordHash: trainerHash,
      },
      create: {
        email: t.email,
        passwordHash: trainerHash,
        fullName: t.fullName,
        phone: t.phone,
        role: Role.TRAINER,
        isActive: true,
        mustChangePassword: false,
      },
    });

    const profile = await prisma.trainerProfile.upsert({
      where: { userId: user.id },
      update: {
        specialty: t.specialty,
        bio: t.bio,
      },
      create: {
        userId: user.id,
        specialty: t.specialty,
        bio: t.bio,
      },
    });

    trainerProfiles.push(profile);
  }

  // 3. Membership Plans
  const planSeeds = [
    {
      name: 'Monthly Basic',
      description: 'Full gym floor access for 30 days.',
      durationDays: 30,
      price: 600,
      maxFreezeDays: 0,
      includesClasses: false,
      isActive: true,
    },
    {
      name: 'Monthly Plus',
      description: 'Gym access plus group classes and up to 5 freeze days.',
      durationDays: 30,
      price: 950,
      maxFreezeDays: 5,
      includesClasses: true,
      isActive: true,
    },
    {
      name: 'Quarterly Pro',
      description: '3-month full membership with classes and 15 freeze days.',
      durationDays: 90,
      price: 2500,
      maxFreezeDays: 15,
      includesClasses: true,
      isActive: true,
    },
    {
      name: 'Annual VIP',
      description: 'Full-year all-access membership with priority freeze allowance.',
      durationDays: 365,
      price: 8500,
      maxFreezeDays: 30,
      includesClasses: true,
      isActive: true,
    },
  ];

  const plansByName = new Map<string, { id: string; price: number }>();
  for (const p of planSeeds) {
    const plan = await prisma.plan.upsert({
      where: { name: p.name },
      update: {
        description: p.description,
        durationDays: p.durationDays,
        price: p.price,
        maxFreezeDays: p.maxFreezeDays,
        includesClasses: p.includesClasses,
        isActive: p.isActive,
      },
      create: p,
    });
    plansByName.set(p.name, { id: plan.id, price: p.price });
  }

  const monthlyBasic = plansByName.get('Monthly Basic')!;
  const monthlyPlus = plansByName.get('Monthly Plus')!;
  const quarterlyPro = plansByName.get('Quarterly Pro')!;

  // 4. Sample Members & MemberProfiles
  const memberSeeds = [
    {
      key: 'active',
      email: 'member.active@forma.local',
      passwordHash: memberHash,
      mustChangePassword: false,
      fullName: 'Youssef Tarek',
      phone: '+201010000001',
      gender: Gender.MALE,
      dob: new Date('1996-05-14T00:00:00.000Z'),
      emergencyContact: 'Tarek Mahmoud (+201099000001)',
      qrToken: 'forma-qr-member-active-0001',
    },
    {
      key: 'expiring',
      email: 'member.expiring@forma.local',
      passwordHash: memberHash,
      mustChangePassword: false,
      fullName: 'Mariam Khaled',
      phone: '+201010000002',
      gender: Gender.FEMALE,
      dob: new Date('1998-09-22T00:00:00.000Z'),
      emergencyContact: 'Khaled Ali (+201099000002)',
      qrToken: 'forma-qr-member-expiring-0002',
    },
    {
      key: 'basic',
      email: 'member.basic@forma.local',
      passwordHash: memberHash,
      mustChangePassword: false,
      fullName: 'Ahmed Mostafa',
      phone: '+201010000003',
      gender: Gender.MALE,
      dob: new Date('1994-11-03T00:00:00.000Z'),
      emergencyContact: 'Mostafa Nabil (+201099000003)',
      qrToken: 'forma-qr-member-basic-0003',
    },
    {
      key: 'frozen',
      email: 'member.frozen@forma.local',
      passwordHash: memberHash,
      mustChangePassword: false,
      fullName: 'Salma Ibrahim',
      phone: '+201010000004',
      gender: Gender.FEMALE,
      dob: new Date('1997-02-19T00:00:00.000Z'),
      emergencyContact: 'Ibrahim Saeed (+201099000004)',
      qrToken: 'forma-qr-member-frozen-0004',
    },
    {
      key: 'expired',
      email: 'member.expired@forma.local',
      passwordHash: memberHash,
      mustChangePassword: false,
      fullName: 'Hassan Sherif',
      phone: '+201010000005',
      gender: Gender.MALE,
      dob: new Date('1992-07-30T00:00:00.000Z'),
      emergencyContact: 'Sherif Fathy (+201099000005)',
      qrToken: 'forma-qr-member-expired-0005',
    },
    {
      key: 'new',
      email: 'member.new@forma.local',
      passwordHash: tempMemberHash,
      mustChangePassword: true,
      fullName: 'Laila Nader',
      phone: '+201010000006',
      gender: Gender.FEMALE,
      dob: new Date('2000-01-12T00:00:00.000Z'),
      emergencyContact: 'Nader Sami (+201099000006)',
      qrToken: 'forma-qr-member-new-0006',
    },
  ];

  const membersByKey = new Map<string, { id: string; userId: string }>();
  for (const m of memberSeeds) {
    const user = await prisma.user.upsert({
      where: { email: m.email },
      update: {
        fullName: m.fullName,
        phone: m.phone,
        role: Role.MEMBER,
        isActive: true,
        mustChangePassword: m.mustChangePassword,
        passwordHash: m.passwordHash,
      },
      create: {
        email: m.email,
        passwordHash: m.passwordHash,
        fullName: m.fullName,
        phone: m.phone,
        role: Role.MEMBER,
        isActive: true,
        mustChangePassword: m.mustChangePassword,
      },
    });

    const profile = await prisma.memberProfile.upsert({
      where: { userId: user.id },
      update: {
        qrToken: m.qrToken,
        dob: m.dob,
        gender: m.gender,
        emergencyContact: m.emergencyContact,
      },
      create: {
        userId: user.id,
        qrToken: m.qrToken,
        dob: m.dob,
        gender: m.gender,
        emergencyContact: m.emergencyContact,
      },
    });

    membersByKey.set(m.key, { id: profile.id, userId: user.id });
  }

  const activeMember = membersByKey.get('active')!;
  const expiringMember = membersByKey.get('expiring')!;
  const basicMember = membersByKey.get('basic')!;
  const frozenMember = membersByKey.get('frozen')!;
  const expiredMember = membersByKey.get('expired')!;

  // 5. Subscriptions (deterministic UUIDs)
  const subscriptionSeeds = [
    {
      id: IDS.subActiveCurrent,
      memberId: activeMember.id,
      planId: quarterlyPro.id,
      status: SubscriptionStatus.ACTIVE,
      startDate: utcDateOffset(-20),
      endDate: utcDateOffset(70),
      freezeDaysUsed: 0,
      createdById: reception.id,
    },
    {
      id: IDS.subExpiring,
      memberId: expiringMember.id,
      planId: monthlyPlus.id,
      status: SubscriptionStatus.ACTIVE,
      startDate: utcDateOffset(-26),
      endDate: utcDateOffset(4),
      freezeDaysUsed: 0,
      createdById: reception.id,
    },
    {
      id: IDS.subBasic,
      memberId: basicMember.id,
      planId: monthlyBasic.id,
      status: SubscriptionStatus.ACTIVE,
      startDate: utcDateOffset(-10),
      endDate: utcDateOffset(20),
      freezeDaysUsed: 0,
      createdById: reception.id,
    },
    {
      id: IDS.subFrozen,
      memberId: frozenMember.id,
      planId: quarterlyPro.id,
      status: SubscriptionStatus.FROZEN,
      startDate: utcDateOffset(-45),
      endDate: utcDateOffset(52),
      freezeDaysUsed: 7,
      createdById: admin.id,
    },
    {
      id: IDS.subExpiredCurrent,
      memberId: expiredMember.id,
      planId: monthlyPlus.id,
      status: SubscriptionStatus.EXPIRED,
      startDate: utcDateOffset(-35),
      endDate: utcDateOffset(-5),
      freezeDaysUsed: 0,
      createdById: reception.id,
    },
    {
      id: IDS.subActivePrevious,
      memberId: activeMember.id,
      planId: monthlyPlus.id,
      status: SubscriptionStatus.EXPIRED,
      startDate: utcDateOffset(-95),
      endDate: utcDateOffset(-65),
      freezeDaysUsed: 0,
      createdById: admin.id,
    },
    {
      id: IDS.subExpiredPrevious,
      memberId: expiredMember.id,
      planId: monthlyBasic.id,
      status: SubscriptionStatus.EXPIRED,
      startDate: utcDateOffset(-125),
      endDate: utcDateOffset(-95),
      freezeDaysUsed: 0,
      createdById: admin.id,
    },
  ];

  for (const s of subscriptionSeeds) {
    await prisma.subscription.upsert({
      where: { id: s.id },
      update: {
        memberId: s.memberId,
        planId: s.planId,
        status: s.status,
        startDate: s.startDate,
        endDate: s.endDate,
        freezeDaysUsed: s.freezeDaysUsed,
        createdById: s.createdById,
      },
      create: s,
    });
  }

  // 6. Active Freeze record for frozen member
  await prisma.freeze.upsert({
    where: { id: IDS.freezeActive },
    update: {
      subscriptionId: IDS.subFrozen,
      startDate: utcDateOffset(-2),
      endDate: utcDateOffset(4),
      reason: 'Business travel',
      createdById: reception.id,
    },
    create: {
      id: IDS.freezeActive,
      subscriptionId: IDS.subFrozen,
      startDate: utcDateOffset(-2),
      endDate: utcDateOffset(4),
      reason: 'Business travel',
      createdById: reception.id,
    },
  });

  // 7. Payments (one per seeded subscription, keyed by unique invoiceNumber)
  const paymentSeeds = [
    {
      invoiceNumber: 'INV-2026-000001',
      subscriptionId: IDS.subActiveCurrent,
      memberId: activeMember.id,
      amount: quarterlyPro.price,
      method: PaymentMethod.CARD,
      receivedById: reception.id,
      paidAt: utcTimestampOffset(-20, 10),
      notes: 'Quarterly Pro renewal',
    },
    {
      invoiceNumber: 'INV-2026-000002',
      subscriptionId: IDS.subExpiring,
      memberId: expiringMember.id,
      amount: monthlyPlus.price,
      method: PaymentMethod.CASH,
      receivedById: reception.id,
      paidAt: utcTimestampOffset(-26, 12),
      notes: 'Paid at reception desk',
    },
    {
      invoiceNumber: 'INV-2026-000003',
      subscriptionId: IDS.subBasic,
      memberId: basicMember.id,
      amount: monthlyBasic.price,
      method: PaymentMethod.CASH,
      receivedById: reception.id,
      paidAt: utcTimestampOffset(-10, 15),
      notes: 'New Monthly Basic signup',
    },
    {
      invoiceNumber: 'INV-2026-000004',
      subscriptionId: IDS.subFrozen,
      memberId: frozenMember.id,
      amount: quarterlyPro.price,
      method: PaymentMethod.TRANSFER,
      receivedById: admin.id,
      paidAt: utcTimestampOffset(-45, 11),
      notes: 'Bank transfer verified',
    },
    {
      invoiceNumber: 'INV-2026-000005',
      subscriptionId: IDS.subExpiredCurrent,
      memberId: expiredMember.id,
      amount: monthlyPlus.price,
      method: PaymentMethod.CARD,
      receivedById: reception.id,
      paidAt: utcTimestampOffset(-35, 18),
      notes: 'Monthly Plus subscription',
    },
    {
      invoiceNumber: 'INV-2026-000006',
      subscriptionId: IDS.subActivePrevious,
      memberId: activeMember.id,
      amount: monthlyPlus.price,
      method: PaymentMethod.TRANSFER,
      receivedById: admin.id,
      paidAt: utcTimestampOffset(-95, 14),
      notes: 'Prior Monthly Plus term',
    },
    {
      invoiceNumber: 'INV-2026-000007',
      subscriptionId: IDS.subExpiredPrevious,
      memberId: expiredMember.id,
      amount: monthlyBasic.price,
      method: PaymentMethod.CASH,
      receivedById: admin.id,
      paidAt: utcTimestampOffset(-125, 9),
      notes: 'Prior Monthly Basic term',
    },
  ];

  for (const p of paymentSeeds) {
    await prisma.payment.upsert({
      where: { invoiceNumber: p.invoiceNumber },
      update: {
        subscriptionId: p.subscriptionId,
        memberId: p.memberId,
        amount: p.amount,
        method: p.method,
        receivedById: p.receivedById,
        paidAt: p.paidAt,
        notes: p.notes,
      },
      create: p,
    });
  }

  // 8. Attendance (ordered newest-first per member so multi-day re-runs never collide on @@unique([memberId, checkInDate]))
  const attendanceSeeds = [
    {
      id: IDS.attendanceActiveToday,
      memberId: activeMember.id,
      checkInAt: utcTimestampOffset(0, 9),
      checkInDate: utcDateOffset(0),
      method: CheckInMethod.QR,
      recordedById: reception.id,
    },
    {
      id: IDS.attendanceActiveMinus2,
      memberId: activeMember.id,
      checkInAt: utcTimestampOffset(-2, 18),
      checkInDate: utcDateOffset(-2),
      method: CheckInMethod.QR,
      recordedById: reception.id,
    },
    {
      id: IDS.attendanceActiveMinus5,
      memberId: activeMember.id,
      checkInAt: utcTimestampOffset(-5, 17),
      checkInDate: utcDateOffset(-5),
      method: CheckInMethod.MANUAL,
      recordedById: admin.id,
    },
    {
      id: IDS.attendanceExpiringToday,
      memberId: expiringMember.id,
      checkInAt: utcTimestampOffset(0, 11),
      checkInDate: utcDateOffset(0),
      method: CheckInMethod.MANUAL,
      recordedById: reception.id,
    },
    {
      id: IDS.attendanceExpiringMinus3,
      memberId: expiringMember.id,
      checkInAt: utcTimestampOffset(-3, 19),
      checkInDate: utcDateOffset(-3),
      method: CheckInMethod.QR,
      recordedById: reception.id,
    },
    {
      id: IDS.attendanceBasicMinus1,
      memberId: basicMember.id,
      checkInAt: utcTimestampOffset(-1, 20),
      checkInDate: utcDateOffset(-1),
      method: CheckInMethod.QR,
      recordedById: reception.id,
    },
  ];

  for (const a of attendanceSeeds) {
    await prisma.attendance.upsert({
      where: { id: a.id },
      update: {
        memberId: a.memberId,
        checkInAt: a.checkInAt,
        checkInDate: a.checkInDate,
        method: a.method,
        recordedById: a.recordedById,
      },
      create: a,
    });
  }

  return {
    users: 2 + trainerSeeds.length + memberSeeds.length,
    trainerProfiles: trainerProfiles.length,
    memberProfiles: memberSeeds.length,
    plans: planSeeds.length,
    subscriptions: subscriptionSeeds.length,
    freezes: 1,
    payments: paymentSeeds.length,
    attendance: attendanceSeeds.length,
  };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then((summary) => {
      console.log('Seed completed successfully:', summary);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
