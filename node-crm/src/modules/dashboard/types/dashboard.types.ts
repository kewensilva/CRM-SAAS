// O Dashboard não armazena dados próprios — apenas agrega informações dos demais
// módulos (product.md > Dashboard). Os 5 indicadores abaixo são exatamente os listados
// em business-rules.md > Dashboard.
// Um ponto por dia dos últimos 14 dias (mais antigo → mais recente) — alimenta os
// gráficos de tendência de cada card do Dashboard. Contagem de criação naquele dia
// (createdAt), não um snapshot histórico do status.
export type DashboardTrendPoint = {
    date: string;
    leadsCount: number;
    dealsInProgress: number;
    dealsWon: number;
    dealsLost: number;
};

export type DashboardSummary = {
    leadsCount: number;
    dealsInProgress: number;
    dealsWon: number;
    dealsLost: number;
    pendingActivities: number;
    trends: DashboardTrendPoint[];
};

// Um ponto por dia — usado pelos sparklines dos cards do Dashboard do Owner (contagem
// de criação naquele dia, mesmo princípio do DashboardTrendPoint por tenant).
export type PlatformTrendPoint = {
    date: string;
    value: number;
};

// Agregado de toda a plataforma (todos os tenants) — só para o Dashboard do Owner.
export type PlatformDashboardSummary = {
    tenantsCount: number;
    usersCount: number;
    leadsCount: number;
    qualifiedLeadsCount: number;
    // % de variação de novos tenants nos últimos 30 dias vs. os 30 dias anteriores.
    newTenantsLast30Days: number;
    newTenantsPercentChange: number;
    tenantsTrend: PlatformTrendPoint[];
    usersTrend: PlatformTrendPoint[];
    leadsTrend: PlatformTrendPoint[];
    qualifiedLeadsTrend: PlatformTrendPoint[];
    tenantStatusBreakdown: { active: number; inactive: number };
};

// O que ACONTECEU numa empresa em um mês (Painel do Dono): leads que entraram, que se
// qualificaram pela 1ª vez (Em andamento/Vendido/Perdido) e que foram ganhos/perdidos no mês.
// Valores (R$) = valor da negociação ou, na falta, o orçado no lead.
export type OwnerMonthMetrics = {
    leads: number;
    qualified: number;
    won: number;
    lost: number;
    wonValue: number;
    lostValue: number;
};

export type OwnerMonthlyTenantCard = {
    tenantId: string;
    name: string;
    domain: string;
    status: "ACTIVE" | "INACTIVE";
    current: OwnerMonthMetrics;
    previous: OwnerMonthMetrics;
};

export type OwnerTenantCardsSummary = {
    // "YYYY-MM"
    month: string;
    previousMonth: string;
    cards: OwnerMonthlyTenantCard[];
};

export type StageChannelRow = {
    label: string;
    leads: number;
    qualified: number;
    won: number;
    lost: number;
};

export type StageChannelTables = {
    stages: StageChannelRow[];
    channels: StageChannelRow[];
};

export type ClientUserActivityItem = {
    userId: string;
    name: string;
    email: string;
    profile: "TENANT_ADMIN" | "MANAGER" | "USER";
    status: "ACTIVE" | "INACTIVE";
    accessCount: number;
    leadActionsCount: number;
    lastActivityAt: Date | null;
};

// Frequência dos clientes: uma linha por empresa (somando os usuários) que abre os usuários.
export type ClientTenantActivityItem = {
    tenantId: string;
    name: string;
    accessCount: number;
    leadActionsCount: number;
    lastActivityAt: Date | null;
    users: ClientUserActivityItem[];
};

export type ClientActivitySummary = {
    periodDays: number;
    tenants: ClientTenantActivityItem[];
};

export type AnalystActivityItem = {
    analystId: string;
    name: string;
    email: string;
    status: "ACTIVE" | "INACTIVE";
    accessCount: number;
    leadActionsCount: number;
    lastActivityAt: Date | null;
};

export type AnalystActivitySummary = {
    periodDays: number;
    analysts: AnalystActivityItem[];
};
