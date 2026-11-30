import {
  WITHDRAWABLE_FEEDBACK_STATUSES,
  type FeedbackStatus,
  type WithdrawableFeedbackStatus,
} from "#shared/feedback/FeedbackStatus";

export function isWithdrawableFeedbackStatus(status: FeedbackStatus): status is WithdrawableFeedbackStatus {
  return WITHDRAWABLE_FEEDBACK_STATUSES.some((value) => value === status);
}
