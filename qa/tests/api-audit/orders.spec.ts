import { test } from '@playwright/test';
import { ORDER_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

auditGroup('orders', ORDER_ENDPOINTS, test);
