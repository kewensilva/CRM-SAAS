import type { NextFunction, Request, Response } from "express";

import { AuthorizationError } from "../errors";

// Só o Analista ou o Owner dentro da base de um cliente (token com analystId/ownerId) — o
// administrador do próprio cliente não passa, mesmo tendo o perfil TENANT_ADMIN.
export const requireDelegatedAccess = (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth.analystId && !req.auth.ownerId) {
        throw new AuthorizationError("Disponível apenas para o analista ou o Owner.");
    }

    next();
};
