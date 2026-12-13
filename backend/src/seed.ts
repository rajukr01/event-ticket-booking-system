import prisma from './config/prisma';
import { config } from './config';
import { hashPassword } from './utils/auth';

async function seedAdmin(): Promise<void> {
  const existing = await prisma.user.findUnique({
    where: { email: config.firstAdmin.email },
  });

  if (existing) {
    console.log(`Admin account already exists: ${config.firstAdmin.email}`);
    return;
  }

  await prisma.user.create({
    data: {
      email: config.firstAdmin.email,
      hashedPassword: await hashPassword(config.firstAdmin.password),
      fullName: config.firstAdmin.name,
      isAdmin: true,
      isActive: true,
    },
  });

  console.log(`Admin account created: ${config.firstAdmin.email}`);
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
