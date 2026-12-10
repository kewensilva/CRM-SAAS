import { prisma } from "../../../shared/database/prisma-client";
import type { LeadNoteEntry } from "../types/lead.types";

type CreateLeadNoteData = {
    tenantId: string;
    leadId: string;
    authorUserId: string | null;
    content: string;
};

const listByLead = (leadId: string, tenantId: string): Promise<LeadNoteEntry[]> =>
    prisma.leadNote.findMany({
        where: { leadId, tenantId },
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true } } },
    });

const create = (data: CreateLeadNoteData): Promise<LeadNoteEntry> =>
    prisma.leadNote.create({ data, include: { author: { select: { name: true } } } });

export const leadNoteRepository = { listByLead, create };
