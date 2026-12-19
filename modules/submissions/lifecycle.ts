import type { SubmissionStatus } from "@/types/domain";

const VALID_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  draft: ["pending"],
  pending: ["under_review", "changes_requested", "approved", "published", "rejected"],
  under_review: ["changes_requested", "approved", "published", "rejected"],
  changes_requested: ["pending", "rejected"],
  approved: ["published", "rejected"],
  published: ["suspended", "archived"],
  rejected: ["pending", "archived"],
  suspended: ["published", "archived"],
  archived: ["published"],
};

export function isValidSubmissionTransition(
  from: SubmissionStatus,
  to: SubmissionStatus
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  draft: "Draft",
  pending: "Pending Review",
  under_review: "Under Review",
  changes_requested: "Changes Requested",
  approved: "Approved",
  published: "Published",
  rejected: "Rejected",
  suspended: "Suspended",
  archived: "Archived",
};

export function isModerationDecisionRequiringNotes(
  status: SubmissionStatus
): boolean {
  return status === "changes_requested" || status === "rejected" || status === "suspended";
}
