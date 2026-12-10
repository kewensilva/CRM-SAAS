import { prisma } from "../../../shared/database/prisma-client";
import { QUALIFIED_LEAD_STATUSES } from "../constants/lead-qualification";
import type { LeadStatus } from "../types/lead.types";

// O que o Painel do Dono precisa para contar, mês a mês, o que aconteceu em cada empresa:
// quando o lead entrou, quando se qualificou pela primeira vez e quando foi fechado (pelo
// histórico de status), o valor do fechamento e a Fonte (Canais).
export type LeadOwnerMetricsSource = {
    tenantId: string;
    status: LeadStatus;
    utmSource: string | null;
    createdAt: Date;
    updatedAt: Date;
    budgetValue: number | null;
    dealValue: number | null;
    history: { toStatus: LeadStatus; changedAt: Date }[];
};

const listForOwnerMetrics = async (tenantIds: string[]): Promise<LeadOwnerMetricsSource[]> => {
    if (tenantIds.length === 0) {
        return [];
    }

    const rows = await prisma.lead.findMany({
        where: { tenantId: { in: tenantIds }, deletedAt: null },
        select: {
            tenantId: true,
            status: true,
            utmSource: true,
            createdAt: true,
            updatedAt: true,
            budgetValue: true,
            deal: { select: { value: true, deletedAt: true } },
            history: {
                where: { toStatus: { in: QUALIFIED_LEAD_STATUSES } },
                select: { toStatus: true, changedAt: true },
                orderBy: { changedAt: "asc" },
            },
        },
    });

    return rows.map(({ deal, budgetValue, ...row }) => ({
        ...row,
        budgetValue: budgetValue?.toNumber() ?? null,
        dealValue: deal && deal.deletedAt === null ? (deal.value?.toNumber() ?? null) : null,
    }));
};

export const leadOwnerMetricsRepository = { listForOwnerMetrics };
