import type { LostLeadSource } from "../../leads/repositories/lead-lost-report.repository";
import { leadClosedAt } from "../../leads/utils/lead-closing";
import type { ReportPeriod } from "../../../shared/helpers/report-period";
import type { LostReasonsReport } from "../types/lost-reasons-report.types";

const NOT_INFORMED = "Não informado";
const FULL_PERCENT = 100;

// Valor em centavos: o da negociação ou, na falta, o orçado no lead.
const valueInCents = (lead: LostLeadSource): number =>
    Math.round((lead.deal?.value ?? lead.budgetValue ?? 0) * 100);

// Vendedor = o responsável pela negociação quando o lead foi perdido (ou o do lead).
const sellerOf = (lead: LostLeadSource): { id: string; name: string } => lead.deal?.responsible ?? lead.responsible;

const reasonOf = (lead: LostLeadSource): string => lead.deal?.lostReason?.trim() || NOT_INFORMED;

// Relatório de motivos de perda: leads perdidos (fechados) no período, agrupados pelo motivo.
// A lista de vendedores do filtro considera o período inteiro, sem o filtro de vendedor — assim
// trocar de vendedor não faz os outros sumirem da lista.
export const buildLostReasonsReport = (
    leads: LostLeadSource[],
    period: ReportPeriod,
    sellerId?: string,
): LostReasonsReport => {
    const inPeriod = leads
        .map((lead) => ({ lead, closedAt: leadClosedAt(lead) as Date }))
        .filter(({ closedAt }) => closedAt >= period.start && closedAt < period.endExclusive);

    const sellers = [...new Map(inPeriod.map(({ lead }) => [sellerOf(lead).id, sellerOf(lead)])).values()].sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR"),
    );

    const selected = sellerId ? inPeriod.filter(({ lead }) => sellerOf(lead).id === sellerId) : inPeriod;
    const groups = new Map<string, { count: number; cents: number }>();

    for (const { lead } of selected) {
        const group = groups.get(reasonOf(lead)) ?? { count: 0, cents: 0 };
        group.count += 1;
        group.cents += valueInCents(lead);
        groups.set(reasonOf(lead), group);
    }

    const total = selected.length;

    return {
        startDate: period.startDate,
        endDate: period.endDate,
        totalLost: total,
        totalValue: [...groups.values()].reduce((sum, group) => sum + group.cents, 0) / 100,
        sellers,
        reasons: [...groups.entries()]
            .map(([reason, group]) => ({
                reason,
                count: group.count,
                percent: total === 0 ? 0 : Math.round((group.count / total) * FULL_PERCENT * 10) / 10,
                value: group.cents / 100,
            }))
            .sort(
                (a, b) =>
                    Number(a.reason === NOT_INFORMED) - Number(b.reason === NOT_INFORMED) ||
                    b.count - a.count ||
                    a.reason.localeCompare(b.reason, "pt-BR"),
            ),
        leads: selected
            .sort((a, b) => b.closedAt.getTime() - a.closedAt.getTime())
            .map(({ lead, closedAt }) => ({
                id: lead.id,
                name: lead.name,
                email: lead.email,
                phone: lead.phone,
                sellerName: sellerOf(lead).name,
                reason: reasonOf(lead),
                value: valueInCents(lead) / 100,
                lostAt: closedAt,
            })),
    };
};
