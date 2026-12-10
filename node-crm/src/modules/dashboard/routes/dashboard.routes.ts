import { Router } from "express";
import type { Router as RouterType } from "express";

import { authenticate } from "../../../shared/middleware/authenticate";
import { authorize } from "../../../shared/middleware/authorize";
import { dashboardController } from "../controllers/dashboard.controller";

export const dashboardRoutes: RouterType = Router();

dashboardRoutes.get(
    "/dashboard",
    authenticate,
    authorize("TENANT_ADMIN", "MANAGER", "USER"),
    dashboardController.get,
);

// Cards de oportunidades (novas, esquecidas, sem atividades, atividades atrasadas/hoje/futuras)
// com comparação ao período anterior.
dashboardRoutes.get(
    "/dashboard/opportunities",
    authenticate,
    authorize("TENANT_ADMIN", "MANAGER", "USER"),
    dashboardController.getOpportunities,
);

dashboardRoutes.get(
    "/dashboard/owner",
    authenticate,
    authorize("OWNER"),
    dashboardController.getPlatform,
);

// Cards por empresa e ranking de frequência dos analistas — só o Owner vê.
dashboardRoutes.get(
    "/dashboard/owner/tenants",
    authenticate,
    authorize("OWNER"),
    dashboardController.getOwnerTenantCards,
);

dashboardRoutes.get(
    "/dashboard/owner/analysts",
    authenticate,
    authorize("OWNER"),
    dashboardController.getAnalystActivity,
);

// Tabelas Etapas/Canais somando as empresas (ou uma só) e frequência dos clientes por empresa.
dashboardRoutes.get(
    "/dashboard/owner/stages-channels",
    authenticate,
    authorize("OWNER"),
    dashboardController.getOwnerStageChannelTables,
);

dashboardRoutes.get(
    "/dashboard/owner/clients",
    authenticate,
    authorize("OWNER"),
    dashboardController.getClientActivity,
);

// Painel inicial do Analista (antes de escolher a empresa): frequência dos clientes dele.
dashboardRoutes.get(
    "/dashboard/analyst/clients",
    authenticate,
    authorize("ANALYST"),
    dashboardController.getClientActivity,
);
