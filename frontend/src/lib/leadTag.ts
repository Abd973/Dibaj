import type { LeadTag } from '../types/lead';

/** Tags the admin may pick for an incomplete form, in workflow order. */
export const leadTags: LeadTag[] = ['INCOMPLETE', 'COMPLETED'];

export const leadTagLabels: Record<LeadTag, string> = {
  INCOMPLETE: 'غير مكتمل',
  COMPLETED: 'مكتمل',
};
