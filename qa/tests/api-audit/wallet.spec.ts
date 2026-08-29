import { test } from '@playwright/test';
import { WALLET_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

auditGroup('wallet', WALLET_ENDPOINTS, test);
