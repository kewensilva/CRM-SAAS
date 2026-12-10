import { z } from "zod";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PERIOD_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

// Indicadores de oportunidades: período em dias de Brasília (inclusive). Sem datas, o service
// usa os últimos 14 dias — o mesmo padrão do Dashboard.
export const opportunityIndicatorsQuerySchema = z
    .object({
        startDate: z.string().regex(ISO_DAY, "Data inicial inválida.").optional(),
        endDate: z.string().regex(ISO_DAY, "Data final inválida.").optional(),
    })
    .refine((data) => Boolean(data.startDate) === Boolean(data.endDate), {
        message: "Informe as duas datas do período.",
        path: ["startDate"],
    })
    .refine(
        (data) =>
            !data.startDate ||
            !data.endDate ||
            (Date.parse(data.endDate) >= Date.parse(data.startDate) &&
                (Date.parse(data.endDate) - Date.parse(data.startDate)) / DAY_MS < MAX_PERIOD_DAYS),
        { message: "Período inválido (até 366 dias, data final depois da inicial).", path: ["endDate"] },
    );

// Período do ranking de analistas. Limitado a 1 ano para a consulta não varrer a tabela de
// acessos inteira por engano.
export const analystActivityQuerySchema = z.object({
    days: z.coerce
        .number({ error: "Período inválido." })
        .int("Período inválido.")
        .min(1, "Período mínimo de 1 dia.")
        .max(365, "Período máximo de 365 dias.")
        .default(30),
});

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// Mês do Painel do Dono ("YYYY-MM"), convertido para o dia 1 em UTC. Sem mês = mês corrente.
const monthField = z
    .string()
    .regex(MONTH, "Mês inválido (use AAAA-MM).")
    .transform((value) => new Date(`${value}-01T00:00:00.000Z`))
    .optional();

export const ownerTenantCardsQuerySchema = z.object({ month: monthField });

export const ownerStageChannelQuerySchema = z.object({
    month: monthField,
    tenantId: z.uuid("Empresa inválida.").optional(),
});
