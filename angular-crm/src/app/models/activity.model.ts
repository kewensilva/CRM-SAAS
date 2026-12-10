export type ActivityStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Activity {
  id: string;
  leadId: string | null;
  dealId: string | null;
  responsibleUserId: string;
  title: string;
  dueDate: string;
  status: ActivityStatus;
  notes: string | null;
  createdAt: string;
  responsible?: { name: string };
}

export interface CreateLeadActivityPayload {
  leadId: string;
  responsibleUserId: string;
  title: string;
  dueDate: string;
  notes?: string;
}
