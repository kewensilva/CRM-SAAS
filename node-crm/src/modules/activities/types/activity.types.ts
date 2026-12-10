export type ActivityStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type Activity = {
    id: string;
    tenantId: string;
    dealId: string | null;
    leadId: string | null;
    responsibleUserId: string;
    title: string;
    dueDate: Date;
    status: ActivityStatus;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
    // Só na listagem: nome do responsável, para a tela mostrar sem outra consulta.
    responsible?: { name: string };
};
