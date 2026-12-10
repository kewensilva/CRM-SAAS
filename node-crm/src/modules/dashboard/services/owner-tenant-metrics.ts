import { isQualifiedLeadStatus } from "../../leads/constants/lead-qualification";
import { leadClosedAt } from "../../leads/utils/lead-closing";
import type { LeadOwnerMetricsSource } from "../../leads/repositories/lead-owner-metrics.repository";
import type {
    OwnerMonthMetrics,
    OwnerMonthlyTenantCard,
    StageChannelRow,
    StageChannelTables,
} from "../types/dashboard.types";

export type InstantRange = { start: Date; endExclusive: Date };

type TenantRow = { id: string; name: string; domain: string; status: "ACTIVE" | "INACTIVE" };

const NOT_INFORMED = "Não informado";
const STAGES: { status: string; label: string }[] = [
    { status: "SEM_CONTATO", label: "Sem contato" },
    { status: "NAO_ATENDE", label: "Não atende" },
    { status: "EM_ANDAMENTO", label: "Em andamento" },
    { status: "VENDIDO", label: "Vendido" },
    { status: "PERDIDO", label: "Perdido" },
];

const inRange = (date: Date | null, range: InstantRange): boolean =>
    date !== null && date >= range.start && date < range.endExclusive;

// Primeira vez que o lead chegou a Em andamento, Vendido ou Perdido. Lead qualificado sem
// histórico (dados antigos) usa a última atualização como melhor estimativa.
export const qualifiedAt = (lead: LeadOwnerMetricsSource): Date | null =>
    lead.history[0]?.changedAt ?? (isQualifiedLeadStatus(lead.status) ? lead.updatedAt : null);

export const closedAt = (lead: LeadOwnerMetricsSource): Date | null => leadClosedAt(lead);

// Valor em centavos: o da negociação (inclusive R$ 0,00 de propósito) ou o orçado no lead.
// Centavos inteiros para a soma não acumular erro de ponto flutuante.
const valueInCents = (lead: LeadOwnerMetricsSource): number =>
    Math.round((lead.dealValue ?? lead.budgetValue ?? 0) * 100);

// O que ACONTECEU no período: leads que entraram, que se qualificaram pela 1ª vez e que foram
// ganhos/perdidos (com a soma dos valores).
export const computeMonthMetrics = (leads: LeadOwnerMetricsSource[], range: InstantRange): OwnerMonthMetrics => {
    let wonCents = 0;
    let lostCents = 0;
    const metrics = { leads: 0, qualified: 0, won: 0, lost: 0 };

    for (const lead of leads) {
        if (inRange(lead.createdAt, range)) {
            metrics.leads += 1;
        }

        if (inRange(qualifiedAt(lead), range)) {
            metrics.qualified += 1;
        }

        if (inRange(closedAt(lead), range)) {
            if (lead.status === "VENDIDO") {
                metrics.won += 1;
                wonCents += valueInCents(lead);
            } else {
                metrics.lost += 1;
                lostCents += valueInCents(lead);
            }
        }
    }

    return { ...metrics, wonValue: wonCents / 100, lostValue: lostCents / 100 };
};

// Um card por empresa com o mês escolhido e o anterior. Ordem: mais leads no mês primeiro e,
// em empate, nome.
export const buildMonthlyTenantCards = (
    tenants: TenantRow[],
    leads: LeadOwnerMetricsSource[],
    current: InstantRange,
    previous: InstantRange,
): OwnerMonthlyTenantCard[] =>
    tenants
        .map((tenant) => {
            const tenantLeads = leads.filter((lead) => lead.tenantId === tenant.id);

            return {
                tenantId: tenant.id,
                name: tenant.name,
                domain: tenant.domain,
                status: tenant.status,
                current: computeMonthMetrics(tenantLeads, current),
                previous: computeMonthMetrics(tenantLeads, previous),
            };
        })
        .sort((a, b) => b.current.leads - a.current.leads || a.name.localeCompare(b.name, "pt-BR"));

const toRow = (label: string, leads: LeadOwnerMetricsSource[]): StageChannelRow => ({
    label,
    leads: leads.length,
    qualified: leads.filter((lead) => isQualifiedLeadStatus(lead.status)).length,
    won: leads.filter((lead) => lead.status === "VENDIDO").length,
    lost: leads.filter((lead) => lead.status === "PERDIDO").length,
});

// "google" / "Google " → "Google" — mesma normalização das tabelas do Dashboard do cliente.
const channelName = (lead: LeadOwnerMetricsSource): string => {
    const source = lead.utmSource?.trim().toLowerCase();

    return source ? source.charAt(0).toUpperCase() + source.slice(1) : NOT_INFORMED;
};

// Tabelas Etapas (status atual) e Canais (Fonte) dos leads recebidos — iguais às do Dashboard
// do cliente, mas somando as empresas escolhidas. "Não informado" fica sempre no fim.
export const buildStageChannelTables = (leads: LeadOwnerMetricsSource[]): StageChannelTables => {
    const groups = new Map<string, LeadOwnerMetricsSource[]>();

    for (const lead of leads) {
        const name = channelName(lead);
        groups.set(name, [...(groups.get(name) ?? []), lead]);
    }

    return {
        stages: STAGES.map(({ status, label }) => toRow(label, leads.filter((lead) => lead.status === status))),
        channels: [...groups.entries()]
            .map(([name, channelLeads]) => toRow(name, channelLeads))
            .sort(
                (a, b) =>
                    Number(a.label === NOT_INFORMED) - Number(b.label === NOT_INFORMED) ||
                    b.leads - a.leads ||
                    a.label.localeCompare(b.label, "pt-BR"),
            ),
    };
};
