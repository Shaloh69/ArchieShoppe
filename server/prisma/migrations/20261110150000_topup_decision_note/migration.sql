-- Phase 5E E11.2 (docs/decisions/refund-reason-and-evidence.md, "Decision reasons reach the user"): the admin's note on a
-- manual top-up decision, kept on the top-up (it lived only in the audit log, so a rejected payer never learned why). Additive.
ALTER TABLE `paymongo_payments` ADD COLUMN `adminNotes` VARCHAR(500) NULL;

-- Backfill from the TOP_UP_APPROVED / TOP_UP_REJECTED audit rows (entity = the top-up's checkoutSessionId).
UPDATE `paymongo_payments` p
JOIN `audit_logs` a ON a.`entity` = p.`checkoutSessionId` AND a.`action` IN ('TOP_UP_APPROVED', 'TOP_UP_REJECTED')
SET p.`adminNotes` = LEFT(JSON_UNQUOTE(JSON_EXTRACT(a.`metadata`, '$.adminNotes')), 500)
WHERE p.`adminNotes` IS NULL
  AND JSON_EXTRACT(a.`metadata`, '$.adminNotes') IS NOT NULL
  AND JSON_TYPE(JSON_EXTRACT(a.`metadata`, '$.adminNotes')) = 'STRING';
