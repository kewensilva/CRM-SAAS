// Quando um lead foi fechado (Vendido/Perdido são finais): a última entrada do histórico com o
// status atual ou, sem histórico (dados antigos), a última atualização. null = ainda aberto.
export const leadClosedAt = (lead: {
    status: string;
    updatedAt: Date;
    history: { toStatus: string; changedAt: Date }[];
}): Date | null => {
    if (lead.status !== "VENDIDO" && lead.status !== "PERDIDO") {
        return null;
    }

    const entry = [...lead.history].reverse().find((item) => item.toStatus === lead.status);

    return entry?.changedAt ?? lead.updatedAt;
};
