import type { Request, Response } from "express";
import type { z } from "zod";

import { ValidationError } from "../../../shared/errors";
import { dashboardService } from "../services/dashboard.service";
import { opportunityIndicatorsService } from "../services/opportunity-indicators.service";
import {
    analystActivityQuerySchema,
    opportunityIndicatorsQuerySchema,
    ownerStageChannelQuerySchema,
    ownerTenantCardsQuerySchema,
} from "../validators/dashboard.validator";

const parseQuery = <T>(schema: z.ZodType<T>, query: unknown): T => {
    const parsed = schema.safeParse(query);

    if (!parsed.success) {
        throw new ValidationError(
            "Parâmetros inválidos.",
            parsed.error.issues.map((issue) => ({ field: String(issue.path[0] ?? "query"), message: issue.message })),
        );
    }

    return parsed.data;
};

const get = async (req: Request, res: Response) => {
    const summary = await dashboardService.getSummary(req.auth.tenantId as string);

    return res.status(200).json({ success: true, data: summary });
};

const getOpportunities = async (req: Request, res: Response) => {
    const parsed = opportunityIndicatorsQuerySchema.safeParse(req.query);

    if (!parsed.success) {
        throw new ValidationError(
            "Parâmetros inválidos.",
            parsed.error.issues.map((issue) => ({ field: String(issue.path[0] ?? "query"), message: issue.message })),
        );
    }

    const { startDate, endDate } = parsed.data;
    const data = await opportunityIndicatorsService.getOpportunityIndicators(
        req.auth.tenantId as string,
        req.auth.userId,
        req.auth.profile,
        startDate && endDate ? { startDate, endDate } : undefined,
    );

    return res.status(200).json({ success: true, data });
};

const getPlatform = async (_req: Request, res: Response) => {
    const summary = await dashboardService.getPlatformSummary();

    return res.status(200).json({ success: true, data: summary });
};

const getOwnerTenantCards = async (req: Request, res: Response) => {
    const { month } = parseQuery(ownerTenantCardsQuerySchema, req.query);
    const data = await dashboardService.getOwnerTenantCards(month);

    return res.status(200).json({ success: true, data });
};

const getOwnerStageChannelTables = async (req: Request, res: Response) => {
    const { month, tenantId } = parseQuery(ownerStageChannelQuerySchema, req.query);
    const data = await dashboardService.getOwnerStageChannelTables(month, tenantId);

    return res.status(200).json({ success: true, data });
};

// Owner: todas as empresas ativas. Analista (painel inicial): só as empresas dele.
const getClientActivity = async (req: Request, res: Response) => {
    const { days } = parseQuery(analystActivityQuerySchema, req.query);
    const analystId = req.auth.profile === "ANALYST" ? req.auth.userId : undefined;
    const data = await dashboardService.getClientActivity(days, analystId);

    return res.status(200).json({ success: true, data });
};

const getAnalystActivity = async (req: Request, res: Response) => {
    const parsed = analystActivityQuerySchema.safeParse(req.query);

    if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
            field: String(issue.path[0] ?? "query"),
            message: issue.message,
        }));

        throw new ValidationError("Parâmetros inválidos.", details);
    }

    const summary = await dashboardService.getAnalystActivity(parsed.data.days);

    return res.status(200).json({ success: true, data: summary });
};

export const dashboardController = {
    getOpportunities,
    get,
    getPlatform,
    getOwnerTenantCards,
    getOwnerStageChannelTables,
    getClientActivity,
    getAnalystActivity,
};
