import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  await prisma.user.upsert({
    where: { email: 'admin@ironcore.local' },
    update: {},
    create: {
      email: 'admin@ironcore.local',
      fullName: 'Test Admin',
      role: 'ADMIN',
      mustChangePassword: false,
      passwordHash: await bcrypt.hash('Admin@123', 10),
    },
  });
}

main().finally(() => prisma.$disconnect());