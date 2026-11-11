import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { FROZEN_NOW, shot, test } from '../_redesign';

/**
 * pages/admin-lockers (Phase 5E E8.2, /lockers rebuilt by the owner's request from the template): the bank with no locker picked,
 * a locker holding an item, a camera test frame (a real frame from the kiosk PC's camera 3, 2026-11-10), a failed test with the
 * camera service offline and the board offline, an out-of-service locker, a camera chosen in Settings, the emergency-unlock
 * confirm, loading and failed, at 390/768/1440 with the reduced-motion twin, on frozen API responses and a mocked admin socket.
 * Reference: design/references/pages/admin-lockers/
 */

test.describe.configure({ timeout: 90_000 });

const FRAME = `data:image/jpeg;base64,${readFileSync(join(__dirname, '../../../../fixtures/visual/redesign/admin/pages-admin-lockers/kiosk-camera-3.jpg')).toString('base64')}`;
const AT = (min: number) => new Date(FROZEN_NOW.getTime() - min * 60_000).toISOString();

const SLOTS = [
  { slotId: 'S-01', status: 'EMPTY', lastEvent: AT(600), cameraIndex: null },
  { slotId: 'S-02', status: 'OCCUPIED', lastEvent: 'ITEM_PLACED', cameraIndex: null, currentItem: { id: 'i-2', title: 'Casio fx-991ES Plus calculator' } },
  { slotId: 'S-03', status: 'EMPTY', lastEvent: AT(1440), cameraIndex: null },
  { slotId: 'S-04', status: 'OCCUPIED', lastEvent: AT(35), cameraIndex: 3, currentItem: { id: 'i-4', title: 'Desk lamp with clamp' } },
  { slotId: 'S-05', status: 'EMPTY', lastEvent: null, cameraIndex: null },
  { slotId: 'S-06', status: 'OUT_OF_SERVICE', lastEvent: AT(2880), cameraIndex: null },
];
const REPORT = {
  days: 30,
  fleet: { totalSlots: 6, occupiedNow: 2, emptyNow: 3, outOfServiceNow: 1, occupancyPercent: 40, totalErrors: 1 },
  errorTrackingSince: '2026-08-29',
  slots: SLOTS.map((s, i) => ({
    slotId: s.slotId, status: s.status, cameraIndex: s.cameraIndex, utilizationPercent: [12, 64, 0, 38, 5, 0][i], downtimePercent: i === 5 ? 40 : 0,
    turnovers: [1, 4, 0, 3, 1, 0][i], averageDwellHours: null, medianDwellHours: null, errorCount: i === 5 ? 1 : 0, lastErrorAt: null, eventCount: 3,
  })),
};
const test0 = (slotId: string, ok: boolean, min: number, cameraIndex: number) => ({
  at: AT(min), ok, cameraIndex, ms: ok ? 2400 : 15000, reason: ok ? null : 'timeout', message: ok ? null : 'The locker camera did not answer in time', by: 'admin',
});
const CAMERAS_ONLINE = {
  online: true,
  lastSeen: AT(0),
  cameras: [0, 1, 2, 3, 4, 5].map((index) => ({ index, name: `USB Camera ${index} (DSHOW)` })),
  slots: SLOTS.map((s, i) => ({
    slotId: s.slotId,
    cameraIndex: s.cameraIndex ?? i,
    assigned: s.cameraIndex !== null,
    lastTest: i === 0 || i === 3 ? test0(s.slotId, true, 50, s.cameraIndex ?? i) : i === 2 ? test0(s.slotId, false, 52, 2) : null,
  })),
};
const CAMERAS_OFFLINE = { ...CAMERAS_ONLINE, online: false, cameras: [] };
const EVENTS = [
  { id: 'e-1', slotId: 'S-04', eventType: 'ITEM_PLACED', source: 'ESP32', createdAt: AT(35) },
  { id: 'e-2', slotId: 'S-04', eventType: 'STATUS_OCCUPIED', source: 'SYSTEM', createdAt: AT(36) },
  { id: 'e-3', slotId: 'S-04', eventType: 'DOOR_OPENED', source: 'ESP32', createdAt: AT(38) },
  { id: 'e-4', slotId: 'S-04', eventType: 'STATUS_LOCKED', source: 'ADMIN', createdAt: AT(1500) },
];

type Opts = { held?: boolean; failed?: boolean; cameras?: object; board?: boolean; test?: 'ok' | 'offline'; awaiting?: object[] };

async function open(page: Page, query: string, opts: Opts = {}) {
  const { held, failed, cameras = CAMERAS_ONLINE, board = true, test = 'ok', awaiting = [] } = opts;
  await page.routeWebSocket(/\/ws\/admin/, (ws) => {
    ws.onMessage(() => {});
    ws.send(JSON.stringify({ type: 'ESP_HEALTH', connected: board, deviceId: 'Kiosk-1', lastSeen: FROZEN_NOW.getTime(), heartbeatCount: 40, rssi: null, uptime: null, freeHeap: null, slots: [] }));
  });
  await page.route((u) => u.pathname === '/api/lockers', async (r) => {
    if (held) return;
    if (failed) return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { slots: SLOTS } });
  });
  await page.route((u) => u.pathname === '/api/reports/lockers', (r) => r.fulfill({ json: REPORT }));
  await page.route((u) => u.pathname === '/api/subscriptions/admin/awaiting-collection', (r) => r.fulfill({ json: { items: awaiting, collectDays: 7 } }));
  await page.route((u) => u.pathname === '/api/lockers/camera-status', (r) => r.fulfill({ json: cameras }));
  await page.route((u) => /^\/api\/lockers\/S-0\d\/events$/.test(u.pathname), (r) =>
    r.fulfill({ json: { events: r.request().url().includes('S-04') ? EVENTS : [] } }),
  );
  await page.route((u) => /^\/api\/lockers\/S-0\d\/camera-test$/.test(u.pathname), (r) =>
    test === 'ok'
      ? r.fulfill({ json: { slotId: 'S-04', cameraIndex: 3, assigned: true, image: FRAME, bytes: 17642, ms: 2412, takenAt: FROZEN_NOW.toISOString() } })
      : r.fulfill({ status: 503, json: { message: 'The locker camera service is offline', reason: 'offline', cameraIndex: 3 } }),
  );
  await loginAs(page, 'admin');
  await page.goto(`/lockers${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-lockers="${held ? 'loading' : failed ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
  if (!held && !failed) {
    await page.locator(`[data-health="board"][data-online="${board}"]`).waitFor();
    if (query.includes('slot=')) await page.locator('[data-locker-events]:not([data-locker-events="loading"])').waitFor();
  }
}

for (const [name, query, opts] of [
  ['bank', '', {}],
  ['locker', '?slot=S-04', {}],
  ['out-of-service', '?slot=S-06', { board: false }],
  ['loading', '', { held: true }],
  ['error', '', { failed: true }],
] as const) {
  test(`lockers: ${name}`, { tag: '@pages/admin-lockers' }, async ({ page }) => {
    await open(page, query, opts as Opts);
    await shot(page, `admin-lockers-${name}`);
  });
}

test('lockers: camera test frame', { tag: '@pages/admin-lockers' }, async ({ page }) => {
  await open(page, '?slot=S-04');
  await page.locator('[data-locker-test]').click();
  await page.locator('[data-locker-test-image]').waitFor();
  await page.waitForFunction(() => (document.querySelector('[data-locker-test-image]') as HTMLImageElement | null)?.complete === true);
  await shot(page, 'admin-lockers-test-frame');
});

test('lockers: camera test failed, services offline', { tag: '@pages/admin-lockers' }, async ({ page }) => {
  await open(page, '?slot=S-04', { cameras: CAMERAS_OFFLINE, board: false, test: 'offline' });
  await page.locator('[data-locker-test]').click();
  await page.locator('[data-locker-test-error]').waitFor();
  await shot(page, 'admin-lockers-test-failed');
});

test('lockers: a camera chosen in settings', { tag: '@pages/admin-lockers' }, async ({ page }) => {
  await open(page, '?slot=S-02');
  await page.locator('[data-locker-camera-choice]').getByText('2', { exact: true }).click();
  await shot(page, 'admin-lockers-settings-choice');
});

// 2026-11-11 (owner: re-verify cameras that moved; docs/decisions/camera-identity-by-usb-path.md): camera 1 changed USB port
// after S-02's last test, camera 4 is missing.
const CAMERAS_MOVED = {
  ...CAMERAS_ONLINE,
  cameras: [0, 1, 2, 3, 5].map((index) => ({ index, name: 'icspring camera', key: `usb#vid_32e6&pid_9211&mi_00#7&${index}&0&0000`, movedAt: index === 1 ? AT(20) : null })),
  missing: [{ index: 4, name: 'USB 2.0 HD 720P PC Camera', key: 'usb#vid_0c45&pid_6388&mi_00#7&98f1776&0&0000', since: AT(15) }],
  slots: CAMERAS_ONLINE.slots.map((s) => ({ ...s, cameraState: s.cameraIndex === 1 ? 'moved' : s.cameraIndex === 4 ? 'missing' : 'ok' })),
};

for (const [name, slot] of [['camera-moved', 'S-02'], ['camera-missing', 'S-05']] as const) {
  test(`lockers: ${name}`, { tag: '@pages/admin-lockers' }, async ({ page }) => {
    await open(page, `?slot=${slot}`, { cameras: CAMERAS_MOVED });
    await page.locator('[data-locker-camera-notice]').waitFor();
    await shot(page, `admin-lockers-${name}`);
  });
}

test('lockers: emergency unlock confirm', { tag: '@pages/admin-lockers' }, async ({ page }) => {
  await open(page, '?slot=S-04');
  await page.locator('[data-locker-unlock]').click();
  await page.locator('[data-locker-unlock-dialog]').getByRole('button', { name: 'Unlock it' }).waitFor();
  await shot(page, 'admin-lockers-unlock-confirm', { fullPage: false });
});

/**
 * Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): S-04's rental ended with the desk lamp inside. Waiting (the seller
 * still has days, Clear disabled), past the 7 days (clearable), and the clear dialog with its reason.
 */
const AWAITING = (clearable: boolean) => [
  {
    id: 'i-4', title: 'Desk lamp with clamp', slotId: 'S-04', seller: { id: 'u-9', fullName: 'Nico L.' },
    awaitingCollectionSince: AT(clearable ? 8 * 1440 : 1440), clearableAt: AT(clearable ? 1440 : -6 * 1440), clearable,
  },
];

for (const [name, clearable, dialog] of [['collect-waiting', false, false], ['collect-clearable', true, false], ['collect-dialog', true, true]] as const) {
  test(`lockers: ${name}`, { tag: '@pages/admin-lockers' }, async ({ page }) => {
    await open(page, '?slot=S-04', { awaiting: AWAITING(clearable) });
    await page.locator(`[data-locker-collect="${clearable ? 'clearable' : 'waiting'}"]`).waitFor();
    if (dialog) {
      await page.locator('[data-locker-clear]').click();
      await page.locator('[data-locker-clear-dialog]').getByRole('button', { name: 'Open and clear' }).waitFor();
    }
    await shot(page, `admin-lockers-${name}`);
  });
}
