import { prisma } from "../../../shared/database/prisma-client";
import type { LeadStatus } from "../types/lead.types";

// Tudo o que os indicadores de oportunidades do Dashboard precisam para reconstruir o estado
// de cada Lead em qualquer instante: histórico de status, observações e atividades.
export type LeadIndicatorSource = {
    id: string;
    status: LeadStatus;
    responsibleUserId: string;
    createdAt: Date;
    history: { toStatus: LeadStatus; changedAt: Date }[];
    notes: { createdAt: Date }[];
    activities: { status: string; dueDate: Date; createdAt: Date; updatedAt: Date }[];
};

const listForIndicators = (tenantId: string): Promise<LeadIndicatorSource[]> =>
    prisma.lead.findMany({
        where: { tenantId, deletedAt: null },
        select: {
            id: true,
            status: true,
            responsibleUserId: true,
            createdAt: true,
            history: { select: { toStatus: true, changedAt: true }, orderBy: { changedAt: "asc" } },
            notes: { select: { createdAt: true } },
            activities: {
                where: { deletedAt: null },
                select: { status: true, dueDate: true, createdAt: true, updatedAt: true },
            },
        },
    });

export const leadIndicatorsRepository = { listForIndicators };
