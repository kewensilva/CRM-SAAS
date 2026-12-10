import { prisma } from "../../../shared/database/prisma-client";

// Leads perdidos de um cliente, com o motivo e o valor da negociação, o vendedor responsável e
// o histórico de "Perdido" (para saber quando foram fechados). Alimenta o relatório de motivos
// de perda.
export type LostLeadSource = {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    status: string;
    updatedAt: Date;
    budgetValue: number | null;
    history: { toStatus: string; changedAt: Date }[];
    responsible: { id: string; name: string };
    deal: { lostReason: string | null; value: number | null; responsible: { id: string; name: string } } | null;
};

const listLostByTenant = async (tenantId: string): Promise<LostLeadSource[]> => {
    const rows = await prisma.lead.findMany({
        where: { tenantId, deletedAt: null, status: "PERDIDO" },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            updatedAt: true,
            budgetValue: true,
            history: {
                where: { toStatus: "PERDIDO" },
                select: { toStatus: true, changedAt: true },
                orderBy: { changedAt: "asc" },
            },
            responsible: { select: { id: true, name: true } },
            deal: {
                select: {
                    lostReason: true,
                    value: true,
                    deletedAt: true,
                    responsible: { select: { id: true, name: true } },
                },
            },
        },
    });

    return rows.map(({ deal, budgetValue, ...row }) => ({
        ...row,
        budgetValue: budgetValue?.toNumber() ?? null,
        deal:
            deal && deal.deletedAt === null
                ? { lostReason: deal.lostReason, value: deal.value?.toNumber() ?? null, responsible: deal.responsible }
                : null,
    }));
};

export const leadLostReportRepository = { listLostByTenant };
