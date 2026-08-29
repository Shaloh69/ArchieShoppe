import { test } from '@playwright/test';
import { LOCKER_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

auditGroup('lockers', LOCKER_ENDPOINTS, test);
