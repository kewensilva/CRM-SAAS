import { buildReportPeriod, todayInBrazil } from "../../../shared/helpers/report-period";
import { leadIndicatorsRepository } from "../../leads/repositories/lead-indicators.repository";
import { isLeadVisibleToRequester } from "../../leads/services/lead.service";
import type { IndicatorKey, IndicatorValue } from "./opportunity-indicators";
import { computeOpportunityIndicators } from "./opportunity-indicators";

const DEFAULT_PERIOD_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export type OpportunityIndicators = {
    startDate: string;
    endDate: string;
    indicators: Record<IndicatorKey, IndicatorValue>;
};

// Sem período informado: os últimos 14 dias terminando hoje (mesmo padrão do Dashboard).
const defaultRange = (): { startDate: string; endDate: string } => {
    const endDate = todayInBrazil();
    const startDate = new Date(Date.parse(endDate) - (DEFAULT_PERIOD_DAYS - 1) * DAY_MS).toISOString().slice(0, 10);

    return { startDate, endDate };
};

const getOpportunityIndicators = async (
    tenantId: string,
    requestingUserId: string,
    requestingProfile: string,
    range?: { startDate: string; endDate: string },
): Promise<OpportunityIndicators> => {
    const { startDate, endDate } = range ?? defaultRange();
    const period = buildReportPeriod(startDate, endDate);
    // Vendedor vê só o que vê no quadro de Leads: a fila "Sem contato" + os leads dele.
    const leads = (await leadIndicatorsRepository.listForIndicators(tenantId)).filter((lead) =>
        isLeadVisibleToRequester(lead, requestingUserId, requestingProfile),
    );

    return { startDate, endDate, indicators: computeOpportunityIndicators(leads, period) };
};

export const opportunityIndicatorsService = { getOpportunityIndicators };
