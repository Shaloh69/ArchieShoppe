import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  console.log('[seed] Seeding kiosk device registry...');
  // The one real ESP32 board that exists today, under the identity it already
  // broadcasts (Phase 4 §4.4 — was previously hardcoded as the literal 'Kiosk-1' in
  // routes/items.ts and orders.ts instead of a real registry row).
  const kiosk1 = await prisma.kioskDevice.upsert({
    where: { deviceId: 'Kiosk-1' },
    update: {},
    create: { deviceId: 'Kiosk-1', label: 'Kiosk PC #1' },
  });

  console.log('[seed] Seeding locker slots...');
  const slots = ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06'];
  for (const slotId of slots) {
    await prisma.lockerSlot.upsert({
      where: { slotId },
      update: {},
      create: { slotId, status: 'EMPTY', kioskDeviceId: kiosk1.id },
    });
  }

  console.log('[seed] Seeding subscription plans...');
  // All five plans documented in Analyzation.md §13 and offered by the shop UI
  // (client/shop/lib/unithrift-mocks.ts). The seed previously created only two, so
  // WEEKLY_2 / MONTHLY_2 / MONTHLY_3 were selectable in the UI but absent from the DB,
  // and ADMIN-METRICS.md §2.4's "subscription plan mix" had nothing to report on.
  const plans = [
    { planKey: 'WEEKLY_1', name: '1 Week', durationDays: 7, price: 149, highlight: false },
    { planKey: 'WEEKLY_2', name: '2 Weeks', durationDays: 14, price: 279, highlight: false },
    { planKey: 'MONTHLY_1', name: '1 Month', durationDays: 30, price: 549, highlight: true },
    { planKey: 'MONTHLY_2', name: '2 Months', durationDays: 60, price: 999, highlight: false },
    { planKey: 'MONTHLY_3', name: '3 Months', durationDays: 90, price: 1399, highlight: false },
  ];
  for (const p of plans) {
    await prisma.lockerSubscriptionPlan.upsert({
      where: { planKey: p.planKey },
      update: {},
      create: p,
    });
  }

  console.log('[seed] Seeding platform config...');
  // platform_fee_rate: percentage added to item price paid by buyer (e.g. 8 = 8%)
  await prisma.platformConfig.upsert({
    where: { key: 'platform_fee_rate' },
    update: {},
    create: { key: 'platform_fee_rate', value: '8' },
  });

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'AdminPassword123!';

  console.log('[seed] Seeding admin user...');
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      fullName: 'System Admin',
      role: 'ADMIN',
      isVerified: true,
    },
  });

  if (process.env.NODE_ENV !== 'production') {
    console.log('[seed] Seeding demo users (dev only)...');
    await prisma.user.upsert({
      where: { email: 'seller@demo.com' },
      update: {},
      create: {
        email: 'seller@demo.com',
        passwordHash: await bcrypt.hash('Demo1234!', 12),
        fullName: 'Demo Seller',
        role: 'SELLER',
        isVerified: true,
        walletBalance: 500,
      },
    });
    await prisma.user.upsert({
      where: { email: 'buyer@demo.com' },
      update: {},
      create: {
        email: 'buyer@demo.com',
        passwordHash: await bcrypt.hash('Demo1234!', 12),
        fullName: 'Demo Buyer',
        role: 'BUYER',
        isVerified: true,
        walletBalance: 1000,
      },
    });
  }

  console.log('[seed] Seed complete.');
}
