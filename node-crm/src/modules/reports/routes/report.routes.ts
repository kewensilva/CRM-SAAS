import { Router } from "express";
import type { Router as RouterType } from "express";

import { authenticate } from "../../../shared/middleware/authenticate";
import { authorize } from "../../../shared/middleware/authorize";
import { reportController } from "../controllers/report.controller";

export const reportRoutes: RouterType = Router();

// Mesmo acesso do Dashboard (Painel) — leitura pra TENANT_ADMIN/MANAGER/USER.
reportRoutes.get(
    "/reports/summary",
    authenticate,
    authorize("TENANT_ADMIN", "MANAGER", "USER"),
    reportController.getSummary,
);

// Motivos de perda: só administrador do cliente — inclui o Analista e o Owner dentro da base,
// que entram como TENANT_ADMIN. Gerente e vendedor não veem.
reportRoutes.get(
    "/reports/lost-reasons",
    authenticate,
    authorize("TENANT_ADMIN"),
    reportController.getLostReasons,
);

reportRoutes.get(
    "/reports/lost-reasons/export",
    authenticate,
    authorize("TENANT_ADMIN"),
    reportController.exportLostReasons,
);
