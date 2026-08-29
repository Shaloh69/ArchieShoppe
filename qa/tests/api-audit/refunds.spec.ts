import { test } from '@playwright/test';
import { REFUND_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

auditGroup('refunds', REFUND_ENDPOINTS, test);
