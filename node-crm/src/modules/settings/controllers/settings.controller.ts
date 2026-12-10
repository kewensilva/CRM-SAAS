import type { Request, Response } from "express";

import { ValidationError } from "../../../shared/errors";
import { settingsService } from "../services/settings.service";
import { updateSettingsSchema, updateSupportEmailSchema } from "../validators/settings.validator";

const get = async (req: Request, res: Response) => {
    const settings = await settingsService.getByTenant(req.auth.tenantId as string);

    return res.status(200).json({ success: true, data: settings });
};

const update = async (req: Request, res: Response) => {
    const parsed = updateSettingsSchema.safeParse(req.body);

    if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
            field: String(issue.path[0] ?? "body"),
            message: issue.message,
        }));

        throw new ValidationError("Dados inválidos.", details);
    }

    const settings = await settingsService.updateByTenant(req.auth.tenantId as string, parsed.data);

    return res.status(200).json({ success: true, data: settings });
};

const getSupportEmail = async (req: Request, res: Response) => {
    const data = await settingsService.getSupportEmail(req.auth.tenantId as string);

    return res.status(200).json({ success: true, data });
};

const updateSupportEmail = async (req: Request, res: Response) => {
    const parsed = updateSupportEmailSchema.safeParse(req.body);

    if (!parsed.success) {
        throw new ValidationError(
            "Dados inválidos.",
            parsed.error.issues.map((issue) => ({ field: "supportEmail", message: issue.message })),
        );
    }

    const data = await settingsService.updateSupportEmail(req.auth.tenantId as string, parsed.data.supportEmail);

    return res.status(200).json({ success: true, data });
};

export const settingsController = {
    get,
    update,
    getSupportEmail,
    updateSupportEmail,
};
