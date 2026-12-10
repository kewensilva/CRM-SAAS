export type LostReasonRow = {
    reason: string;
    count: number;
    // % dos leads perdidos no período (uma casa decimal).
    percent: number;
    value: number;
};

export type LostLeadRow = {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    sellerName: string;
    reason: string;
    value: number;
    lostAt: Date;
};

export type LostReasonsReport = {
    startDate: string;
    endDate: string;
    totalLost: number;
    totalValue: number;
    // Vendedores com perdas no período (para o filtro).
    sellers: { id: string; name: string }[];
    reasons: LostReasonRow[];
    leads: LostLeadRow[];
};
