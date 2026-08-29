import { test } from '@playwright/test';
import { ITEM_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

auditGroup('items', ITEM_ENDPOINTS, test);
