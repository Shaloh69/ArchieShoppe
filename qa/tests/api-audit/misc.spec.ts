import { test } from '@playwright/test';
import { MISC_ENDPOINTS } from './_endpoints';
import { auditGroup } from './_helpers';

// config / wishlist / reviews / cashouts — four endpoint groups that exist in the code
// and appear nowhere in Analyzation.md §5.
auditGroup('config, wishlist, reviews, cashouts', MISC_ENDPOINTS, test);
