export const FeedbackStatus = {
  NEW: { name: "NEW", value: "new", isClosed: false, isWithdrawable: true },
  TRIAGED: { name: "TRIAGED", value: "triaged", isClosed: false, isWithdrawable: true },
  IN_PROGRESS: { name: "IN_PROGRESS", value: "in_progress", isClosed: false, isWithdrawable: false },
  RESOLVED: { name: "RESOLVED", value: "resolved", isClosed: true, isWithdrawable: false },
  WONT_FIX: { name: "WONT_FIX", value: "wont_fix", isClosed: true, isWithdrawable: false },
  DUPLICATE: { name: "DUPLICATE", value: "duplicate", isClosed: true, isWithdrawable: false },
  WITHDRAWN: { name: "WITHDRAWN", value: "withdrawn", isClosed: true, isWithdrawable: false },
} as const;

type FeedbackStatusEntry = (typeof FeedbackStatus)[keyof typeof FeedbackStatus];
type ClosedFeedbackStatusEntry = Extract<FeedbackStatusEntry, { readonly isClosed: true }>;
type WithdrawableFeedbackStatusEntry = Extract<FeedbackStatusEntry, { readonly isWithdrawable: true }>;

export type FeedbackStatus = FeedbackStatusEntry["value"];
export type ClosedFeedbackStatus = ClosedFeedbackStatusEntry["value"];
export type WithdrawableFeedbackStatus = WithdrawableFeedbackStatusEntry["value"];

export const FEEDBACK_STATUSES: readonly FeedbackStatus[] = Object.values(FeedbackStatus).map(({ value }) => value);
export const CLOSED_FEEDBACK_STATUSES: readonly ClosedFeedbackStatus[] = Object.values(FeedbackStatus)
  .filter((entry): entry is ClosedFeedbackStatusEntry => entry.isClosed)
  .map(({ value }) => value);
export const WITHDRAWABLE_FEEDBACK_STATUSES: readonly WithdrawableFeedbackStatus[] = Object.values(FeedbackStatus)
  .filter((entry): entry is WithdrawableFeedbackStatusEntry => entry.isWithdrawable)
  .map(({ value }) => value);
