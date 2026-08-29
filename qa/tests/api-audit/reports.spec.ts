import { test } from '@playwright/test';
import { REPORT_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

// Phase 2 §2.1b extends this file with the new ADMIN-METRICS.md endpoints
// (/reports/lockers, /orders-funnel, /verification, /inventory, /financial-health,
// /users) rather than starting a second suite.
auditGroup('reports', REPORT_ENDPOINTS, test);
