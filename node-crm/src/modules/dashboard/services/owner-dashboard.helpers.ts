import type { ClientUserActivityRow } from "../../access-logs/repositories/access-log.repository";
import type { AnalystActivityItem, ClientTenantActivityItem } from "../types/dashboard.types";

// Ranking de frequência: mais acessos primeiro; empate decide por movimentações de lead e
// depois por nome. Analistas sem nenhuma atividade ficam no fim, em ordem alfabética.
export const sortAnalystsByActivity = (analysts: AnalystActivityItem[]): AnalystActivityItem[] => {
    return [...analysts].sort(
        (a, b) =>
            b.accessCount - a.accessCount ||
            b.leadActionsCount - a.leadActionsCount ||
            a.name.localeCompare(b.name, "pt-BR"),
    );
};

type ActivityTotals = { accessCount: number; leadActionsCount: number; name: string };

const byActivity = (a: ActivityTotals, b: ActivityTotals): number =>
    b.accessCount - a.accessCount || b.leadActionsCount - a.leadActionsCount || a.name.localeCompare(b.name, "pt-BR");

const latestDate = (dates: (Date | null)[]): Date | null =>
    dates.reduce<Date | null>((latest, date) => (date && (!latest || date > latest) ? date : latest), null);

// Frequência dos clientes: uma linha por empresa somando os usuários dela, que abre os
// usuários. Empresas sem usuários aparecem zeradas. Mesma ordem do ranking de analistas.
export const groupClientActivity = (
    tenants: { id: string; name: string }[],
    rows: ClientUserActivityRow[],
): ClientTenantActivityItem[] =>
    tenants
        .map((tenant) => {
            const users = rows
                .filter((row) => row.tenantId === tenant.id)
                .map(({ tenantId: _tenantId, ...user }) => user)
                .sort(byActivity);

            return {
                tenantId: tenant.id,
                name: tenant.name,
                accessCount: users.reduce((sum, user) => sum + user.accessCount, 0),
                leadActionsCount: users.reduce((sum, user) => sum + user.leadActionsCount, 0),
                lastActivityAt: latestDate(users.map((user) => user.lastActivityAt)),
                users,
            };
        })
        .sort(byActivity);
