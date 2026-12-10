export interface DashboardTrendPoint {
  date: string;
  leadsCount: number;
  dealsInProgress: number;
  dealsWon: number;
  dealsLost: number;
}

export interface DashboardSummary {
  leadsCount: number;
  dealsInProgress: number;
  dealsWon: number;
  dealsLost: number;
  pendingActivities: number;
  trends: DashboardTrendPoint[];
}

export interface PlatformTrendPoint {
  date: string;
  value: number;
}

export interface PlatformDashboardSummary {
  tenantsCount: number;
  usersCount: number;
  leadsCount: number;
  qualifiedLeadsCount: number;
  newTenantsLast30Days: number;
  newTenantsPercentChange: number;
  tenantsTrend: PlatformTrendPoint[];
  usersTrend: PlatformTrendPoint[];
  leadsTrend: PlatformTrendPoint[];
  qualifiedLeadsTrend: PlatformTrendPoint[];
  tenantStatusBreakdown: { active: number; inactive: number };
}

// Um card por empresa no Dashboard do Owner. Contagens pelo STATUS ATUAL do lead:
// qualificado = Em andamento + Vendido + Perdido (quem foi vendido ou perdido continua
// qualificado), perdido = Perdido, ganho = Vendido.
// O que aconteceu na empresa no mês (Painel do Dono): leads que entraram, qualificados pela 1ª
// vez, ganhos e perdidos fechados no mês e os valores (R$).
export interface OwnerMonthMetrics {
  leads: number;
  qualified: number;
  won: number;
  lost: number;
  wonValue: number;
  lostValue: number;
}

export interface OwnerMonthlyTenantCard {
  tenantId: string;
  name: string;
  domain: string;
  status: 'ACTIVE' | 'INACTIVE';
  current: OwnerMonthMetrics;
  previous: OwnerMonthMetrics;
}

export interface OwnerTenantCardsSummary {
  month: string;
  previousMonth: string;
  cards: OwnerMonthlyTenantCard[];
}

export interface StageChannelRow {
  label: string;
  leads: number;
  qualified: number;
  won: number;
  lost: number;
}

export interface StageChannelTables {
  stages: StageChannelRow[];
  channels: StageChannelRow[];
}

export interface ClientUserActivityItem {
  userId: string;
  name: string;
  email: string;
  profile: 'TENANT_ADMIN' | 'MANAGER' | 'USER';
  status: 'ACTIVE' | 'INACTIVE';
  accessCount: number;
  leadActionsCount: number;
  lastActivityAt: string | null;
}

export interface ClientTenantActivityItem {
  tenantId: string;
  name: string;
  accessCount: number;
  leadActionsCount: number;
  lastActivityAt: string | null;
  users: ClientUserActivityItem[];
}

export interface ClientActivitySummary {
  periodDays: number;
  tenants: ClientTenantActivityItem[];
}

export interface AnalystActivityItem {
  analystId: string;
  name: string;
  email: string;
  status: 'ACTIVE' | 'INACTIVE';
  // Logins + entradas na base de um cliente no período.
  accessCount: number;
  // Mudanças de status de leads feitas pelo analista no período.
  leadActionsCount: number;
  lastActivityAt: string | null;
}

export interface AnalystActivitySummary {
  periodDays: number;
  analysts: AnalystActivityItem[];
}

// Cards de oportunidades do Dashboard (GET /dashboard/opportunities).
export type OpportunityIndicatorKey =
  | 'newOpportunities'
  | 'forgotten'
  | 'withoutActivities'
  | 'overdueActivities'
  | 'activitiesToday'
  | 'upcomingActivities';

export interface OpportunityIndicatorValue {
  current: number;
  previous: number;
  leadIds: string[];
}

export interface OpportunityIndicators {
  startDate: string;
  endDate: string;
  indicators: Record<OpportunityIndicatorKey, OpportunityIndicatorValue>;
}
