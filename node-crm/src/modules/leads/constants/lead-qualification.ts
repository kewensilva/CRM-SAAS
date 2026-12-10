import type { LeadStatus } from "../types/lead.types";

// Regra ÚNICA de "lead qualificado" do sistema (Dashboard da plataforma, cards por empresa do
// Owner e Relatórios). Qualificado é quem chegou a "Em andamento", Vendido ou Perdido. Desde
// 12/2026 o Kanban permite ir direto de Sem contato/Não atende para Vendido ou Perdido (ver
// moveLeadStatus) — decisão do produto: esses leads também contam como qualificados.
export const QUALIFIED_LEAD_STATUSES: LeadStatus[] = ["EM_ANDAMENTO", "VENDIDO", "PERDIDO"];

export const isQualifiedLeadStatus = (status: string): boolean =>
    (QUALIFIED_LEAD_STATUSES as string[]).includes(status);
