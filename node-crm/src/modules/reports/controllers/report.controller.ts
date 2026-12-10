import type { Request, Response } from "express";

import { ValidationError } from "../../../shared/errors";
import { reportService } from "../services/report.service";
import { resolveReportPeriod } from "../../../shared/helpers/report-period";
import { lostReasonsReportService } from "../services/lost-reasons-report.service";
import { lostReasonsFilterSchema, reportPeriodQuerySchema } from "../validators/report.validator";

// Período + vendedor do relatório de motivos de perda.
const parseLostReasonsQuery = (query: unknown) => {
    const period = reportPeriodQuerySchema.safeParse(query);
    const filter = lostReasonsFilterSchema.safeParse(query);
    const issues = [...(period.error?.issues ?? []), ...(filter.error?.issues ?? [])];

    if (!period.success || !filter.success) {
        throw new ValidationError(
            "Dados inválidos.",
            issues.map((issue) => ({ field: String(issue.path[0] ?? "query"), message: issue.message })),
        );
    }

    return { period: resolveReportPeriod(period.data), sellerId: filter.data.sellerId };
};

const getSummary = async (req: Request, res: Response) => {
    const parsed = reportPeriodQuerySchema.safeParse(req.query);

    if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
            field: String(issue.path[0] ?? "query"),
            message: issue.message,
        }));

        throw new ValidationError("Dados inválidos.", details);
    }

    const summary = await reportService.getSummary(
        req.auth.tenantId as string,
        resolveReportPeriod(parsed.data),
    );

    return res.status(200).json({ success: true, data: summary });
};

const getLostReasons = async (req: Request, res: Response) => {
    const { period, sellerId } = parseLostReasonsQuery(req.query);
    const data = await lostReasonsReportService.getReport(req.auth.tenantId as string, period, sellerId);

    return res.status(200).json({ success: true, data });
};

const exportLostReasons = async (req: Request, res: Response) => {
    const { period, sellerId } = parseLostReasonsQuery(req.query);
    const buffer = await lostReasonsReportService.exportReport(
        req.auth.tenantId as string,
        req.auth.userId,
        period,
        sellerId,
    );

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="motivos-de-perda.xlsx"');

    return res.status(200).send(Buffer.from(buffer));
};

export const reportController = {
    getSummary,
    getLostReasons,
    exportLostReasons,
};
