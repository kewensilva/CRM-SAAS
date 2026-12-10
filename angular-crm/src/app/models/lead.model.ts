export type LeadStatus = 'SEM_CONTATO' | 'NAO_ATENDE' | 'EM_ANDAMENTO' | 'VENDIDO' | 'PERDIDO';

// Origem: por onde o Lead entrou no CRM, calculada pelo backend (não é a Fonte/UTM).
export type LeadSource = 'Site' | 'Meta' | 'Manual';

export type DealStatus = 'IN_PROGRESS' | 'WON' | 'LOST';

// Só relevante quando o Deal é Vendido — UNICO é o default (inclusive negociações
// fechadas antes desta feature).
export type DealPaymentType = 'UNICO' | 'RECORRENTE';

export const DEAL_INSTALLMENT_OPTIONS = [3, 6, 12, 24, 36] as const;

export interface LeadDeal {
  id: string;
  status: DealStatus;
  value: string | null;
  lostReason: string | null;
  paymentType: DealPaymentType;
  installments: number | null;
  productId: string | null;
  // Quando o lead foi fechado (Vendido/Perdido).
  createdAt: string;
}

export interface Lead {
  id: string;
  tenantId: string;
  companyId: string | null;
  responsibleUserId: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: LeadStatus;
  budgetValue: string | null;
  // Fonte do Lead (ver shared/utils/lead-source.util.ts) — capturada só na criação (UTM do
  // site ou plataforma do Meta Lead Ads), nunca editável.
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  deal: LeadDeal | null;
  source: LeadSource;
}

export interface MoveLeadStatusPayload {
  status: LeadStatus;
  value?: number;
  lostReason?: string;
  paymentType?: DealPaymentType;
  installments?: number;
  productId?: string;
}

export interface MoveLeadStatusResult {
  leadStatus: LeadStatus;
  budgetValue: string | null;
  deal: LeadDeal | null;
}

export interface UpdateLeadPayload {
  name?: string;
  email?: string;
  phone?: string;
}

// Observação do histórico do Lead (cada "Salvar" vira um item). author nulo = integração
// (ex.: mensagem do formulário do site) ou observação antiga migrada.
export interface LeadNote {
  id: string;
  leadId: string;
  authorUserId: string | null;
  content: string;
  createdAt: string;
  author: { name: string } | null;
}

export interface CreateLeadPayload {
  name: string;
  email?: string;
  phone?: string;
}

export interface ImportLeadsResult {
  createdCount: number;
  errors: { row: number; message: string }[];
}

export interface LeadHistoryEntry {
  id: string;
  tenantId: string;
  leadId: string;
  fromStatus: LeadStatus | null;
  toStatus: LeadStatus;
  changedByUserId: string | null;
  changedAt: string;
  changedByUser: { name: string } | null;
}
