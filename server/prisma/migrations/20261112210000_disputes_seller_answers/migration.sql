-- Phase 5E E11.17 / E11.23 (docs/decisions/disputes-and-seller-answers.md), additive: a charged person disputes a penalty once and an
-- admin upholds or waives it; the seller answers a refund request (accept / contest) within 48 h, the admin still decides.
ALTER TABLE `penalties`
  ADD COLUMN `disputeText` VARCHAR(500) NULL,
  ADD COLUMN `disputedAt` DATETIME(3) NULL,
  ADD COLUMN `disputeDecision` VARCHAR(10) NULL,
  ADD COLUMN `disputeNote` VARCHAR(500) NULL,
  ADD COLUMN `disputeDecidedAt` DATETIME(3) NULL;

ALTER TABLE `refunds`
  ADD COLUMN `sellerResponse` VARCHAR(10) NULL,
  ADD COLUMN `sellerNote` VARCHAR(500) NULL,
  ADD COLUMN `sellerRespondedAt` DATETIME(3) NULL;

ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE', 'LISTING_REVIEWED', 'VERIFICATION_DECIDED', 'ORDER_CANCELLED', 'PICKUP_REMINDER', 'RENTAL_ENDING', 'PENALTY_ISSUED', 'PENALTY_DECIDED', 'STOCK_REPORT_DECIDED', 'PROBLEM_REPORT_DECIDED', 'REFUND_ANSWERED') NOT NULL;
