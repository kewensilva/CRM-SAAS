import { leadLostReportRepository } from "../../leads/repositories/lead-lost-report.repository";
import { tenantRepository } from "../../tenants/repositories/tenant.repository";
import { userRepository } from "../../users/repositories/user.repository";
import type { ReportPeriod } from "../../../shared/helpers/report-period";
import type { LostReasonsReport } from "../types/lost-reasons-report.types";
import { buildLostReasonsWorkbook } from "./lost-reasons-export";
import { buildLostReasonsReport } from "./lost-reasons-report";

const getReport = async (tenantId: string, period: ReportPeriod, sellerId?: string): Promise<LostReasonsReport> =>
    buildLostReasonsReport(await leadLostReportRepository.listLostByTenant(tenantId), period, sellerId);

const exportReport = async (
    tenantId: string,
    userId: string,
    period: ReportPeriod,
    sellerId?: string,
) => {
    const [report, tenant, user] = await Promise.all([
        getReport(tenantId, period, sellerId),
        tenantRepository.findById(tenantId),
        userRepository.findById(userId),
    ]);
    const seller = sellerId ? report.sellers.find((item) => item.id === sellerId) : null;

    return buildLostReasonsWorkbook(report, {
        tenantName: tenant?.name ?? "",
        exportedByName: user?.name ?? "",
        sellerName: seller?.name ?? "Todos",
    });
};

export const lostReasonsReportService = { getReport, exportReport };
