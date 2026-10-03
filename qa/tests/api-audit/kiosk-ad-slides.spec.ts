import { test } from '@playwright/test';
import { KIOSK_AD_SLIDE_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

// Phase 4 §4.2 — kiosk attract-loop ad content, now admin-configurable.
auditGroup('kiosk ad slides', KIOSK_AD_SLIDE_ENDPOINTS, test);
