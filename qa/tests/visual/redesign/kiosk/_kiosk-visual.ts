import type { Page } from '@playwright/test';

/** A signed-in kiosk buyer, served frozen (the session restore and /me), so screens that need one never move between runs. */
export async function frozenBuyer(page: Page, balance = '500.00') {
  await page.route((u) => u.pathname === '/api/auth/refresh', (r) => r.fulfill({ json: { accessToken: 'visual-token' } }));
  await page.route((u) => u.pathname === '/api/auth/me', (r) =>
    r.fulfill({ json: { user: { id: 'visual-buyer', email: 'student@uclm.edu.ph', fullName: 'Maria Santos', role: 'BUYER', walletBalance: balance } } }),
  );
}
