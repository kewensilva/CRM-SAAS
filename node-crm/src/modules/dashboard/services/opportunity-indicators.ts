import type { LeadIndicatorSource } from "../../leads/repositories/lead-indicators.repository";

// Indicadores de oportunidades do Dashboard (decisões do produto, 12/2026):
// - Novas: leads criados no período (x período anterior de mesmo tamanho).
// - Sem atividades: leads em "Sem contato".
// - Esquecidas: SÓ "Não atende" há mais de 48h sem atividade nem observação — as 48h contam do
//   mais recente entre a entrada em Não atende, a última atividade e a última observação.
// - Atrasadas / Para hoje / Em andamento: atividade pendente vencida / marcada para hoje (ainda
//   não vencida) / com data depois de hoje.
// Os cards "foto" comparam o estado agora com o estado no fim do período anterior,
// reconstruído pelo histórico de status. Leads Vendidos/Perdidos não contam como oportunidade.

const HOUR_MS = 60 * 60 * 1000;
const FORGOTTEN_AFTER_MS = 48 * HOUR_MS;
const BRAZIL_UTC_OFFSET_MS = 3 * HOUR_MS;
const DAY_MS = 24 * HOUR_MS;
const CLOSED_STATUSES = ["VENDIDO", "PERDIDO"];
const OPEN_ACTIVITY_STATUSES = ["PENDING", "IN_PROGRESS"];

export type IndicatorKey =
    | "newOpportunities"
    | "forgotten"
    | "withoutActivities"
    | "overdueActivities"
    | "activitiesToday"
    | "upcomingActivities";

export type IndicatorValue = { current: number; previous: number; leadIds: string[] };

type SnapshotKey = Exclude<IndicatorKey, "newOpportunities">;

// Fim do dia (em Brasília) do instante informado — limite entre "hoje" e "depois de hoje".
const endOfBrazilDay = (at: Date): number => {
    const local = at.getTime() - BRAZIL_UTC_OFFSET_MS;

    return Math.floor(local / DAY_MS) * DAY_MS + DAY_MS + BRAZIL_UTC_OFFSET_MS;
};

// Status do lead naquele instante, pelo histórico. Sem nenhuma mudança depois do instante, vale o
// status atual do lead (a fonte da verdade, caso algum status tenha sido gravado sem histórico).
const statusAt = (lead: LeadIndicatorSource, at: Date): { status: string; since: Date } | null => {
    if (lead.createdAt > at) {
        return null;
    }

    const entries = lead.history.filter((entry) => entry.changedAt <= at);
    const last = entries[entries.length - 1];
    const changedLater = lead.history.length > entries.length;

    return {
        status: changedLater ? (last?.toStatus ?? lead.status) : lead.status,
        since: last?.changedAt ?? lead.createdAt,
    };
};

// Atividade pendente naquele instante: já existia e ainda não tinha sido encerrada. Sem data de
// conclusão no banco, a última atualização de uma atividade encerrada marca o encerramento.
const pendingAt = (activities: LeadIndicatorSource["activities"], at: Date) =>
    activities.filter(
        (activity) =>
            activity.createdAt <= at && (OPEN_ACTIVITY_STATUSES.includes(activity.status) || activity.updatedAt > at),
    );

const lastTouchAt = (lead: LeadIndicatorSource, since: Date, at: Date): number =>
    Math.max(
        since.getTime(),
        ...lead.notes.filter((note) => note.createdAt <= at).map((note) => note.createdAt.getTime()),
        ...lead.activities.filter((activity) => activity.createdAt <= at).map((activity) => activity.createdAt.getTime()),
    );

const snapshotKeys = (lead: LeadIndicatorSource, at: Date): SnapshotKey[] => {
    const state = statusAt(lead, at);

    if (!state || CLOSED_STATUSES.includes(state.status)) {
        return [];
    }

    const keys: SnapshotKey[] = [];
    const pending = pendingAt(lead.activities, at);
    const dayEnd = endOfBrazilDay(at);

    if (state.status === "SEM_CONTATO") {
        keys.push("withoutActivities");
    }

    if (state.status === "NAO_ATENDE" && at.getTime() - lastTouchAt(lead, state.since, at) > FORGOTTEN_AFTER_MS) {
        keys.push("forgotten");
    }

    if (pending.some((activity) => activity.dueDate < at)) {
        keys.push("overdueActivities");
    }

    if (pending.some((activity) => activity.dueDate >= at && activity.dueDate.getTime() < dayEnd)) {
        keys.push("activitiesToday");
    }

    if (pending.some((activity) => activity.dueDate.getTime() >= dayEnd)) {
        keys.push("upcomingActivities");
    }

    return keys;
};

const countSnapshot = (leads: LeadIndicatorSource[], at: Date): Map<SnapshotKey, string[]> => {
    const result = new Map<SnapshotKey, string[]>();

    for (const lead of leads) {
        for (const key of snapshotKeys(lead, at)) {
            result.set(key, [...(result.get(key) ?? []), lead.id]);
        }
    }

    return result;
};

const SNAPSHOT_KEYS: SnapshotKey[] = [
    "forgotten",
    "withoutActivities",
    "overdueActivities",
    "activitiesToday",
    "upcomingActivities",
];

export const computeOpportunityIndicators = (
    leads: LeadIndicatorSource[],
    period: { start: Date; endExclusive: Date },
    now: Date = new Date(),
): Record<IndicatorKey, IndicatorValue> => {
    const length = period.endExclusive.getTime() - period.start.getTime();
    const previousStart = new Date(period.start.getTime() - length);
    const currentAt = new Date(Math.min(now.getTime(), period.endExclusive.getTime() - 1));
    const createdIn = (from: Date, to: Date) => leads.filter((lead) => lead.createdAt >= from && lead.createdAt < to);

    const current = countSnapshot(leads, currentAt);
    const previous = countSnapshot(leads, period.start);
    const newNow = createdIn(period.start, period.endExclusive);

    const snapshots = Object.fromEntries(
        SNAPSHOT_KEYS.map((key) => [
            key,
            { current: current.get(key)?.length ?? 0, previous: previous.get(key)?.length ?? 0, leadIds: current.get(key) ?? [] },
        ]),
    ) as Record<SnapshotKey, IndicatorValue>;

    return {
        newOpportunities: {
            current: newNow.length,
            previous: createdIn(previousStart, period.start).length,
            leadIds: newNow.map((lead) => lead.id),
        },
        ...snapshots,
    };
};
