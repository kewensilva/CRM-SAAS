export type Settings = {
    id: string;
    tenantId: string;
    logoUrl: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
    supportEmail: string | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
};

// O que as Configurações gerais devolvem: sem o e-mail de chamados, que só o Analista/Owner vê.
export type PublicSettings = Omit<Settings, "supportEmail">;

export type SupportEmailSettings = {
    supportEmail: string | null;
    // Para onde os chamados vão quando supportEmail está vazio.
    defaultEmail: string;
};
