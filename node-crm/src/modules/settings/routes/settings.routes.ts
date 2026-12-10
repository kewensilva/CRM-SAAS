import { Router } from "express";
import type { Router as RouterType } from "express";

import { authenticate } from "../../../shared/middleware/authenticate";
import { authorize } from "../../../shared/middleware/authorize";
import { requireDelegatedAccess } from "../../../shared/middleware/require-delegated-access";
import { settingsController } from "../controllers/settings.controller";

export const settingsRoutes: RouterType = Router();

settingsRoutes.get(
    "/settings",
    authenticate,
    authorize("TENANT_ADMIN"),
    settingsController.get,
);
settingsRoutes.put(
    "/settings",
    authenticate,
    authorize("TENANT_ADMIN"),
    settingsController.update,
);

// E-mail que recebe os chamados do cliente: só Analista/Owner dentro da base.
settingsRoutes.get(
    "/settings/support-email",
    authenticate,
    authorize("TENANT_ADMIN"),
    requireDelegatedAccess,
    settingsController.getSupportEmail,
);
settingsRoutes.put(
    "/settings/support-email",
    authenticate,
    authorize("TENANT_ADMIN"),
    requireDelegatedAccess,
    settingsController.updateSupportEmail,
);
