import type { ClientUserActivityRow } from "../../access-logs/repositories/access-log.repository";
import type { AnalystActivityItem } from "../types/dashboard.types";
import { groupClientActivity, sortAnalystsByActivity } from "./owner-dashboard.helpers";

const tenant = (id: string, name: string) => ({
    id,
    name,
    domain: `${id}.cmb.dev`,
    status: "ACTIVE" as const,
});

const analyst = (overrides: Partial<AnalystActivityItem>): AnalystActivityItem => ({
    analystId: "a",
    name: "A",
    email: "a@cmb.dev",
    status: "ACTIVE",
    accessCount: 0,
    leadActionsCount: 0,
    lastActivityAt: null,
    ...overrides,
});

describe("groupClientActivity", () => {
    const user = (overrides: Partial<ClientUserActivityRow>): ClientUserActivityRow => ({
        userId: "u",
        tenantId: "t1",
        name: "U",
        email: "u@cmb.dev",
        profile: "USER",
        status: "ACTIVE",
        accessCount: 0,
        leadActionsCount: 0,
        lastActivityAt: null,
        ...overrides,
    });

    it("soma os usuários de cada empresa e ordena empresas e usuários por atividade", () => {
        const result = groupClientActivity(
            [tenant("t1", "Zeta"), tenant("t2", "Alfa"), tenant("t3", "Beta")],
            [
                user({ userId: "1", tenantId: "t1", name: "Ana", accessCount: 1, lastActivityAt: new Date("2026-12-01") }),
                user({ userId: "2", tenantId: "t1", name: "Bia", accessCount: 4, leadActionsCount: 2, lastActivityAt: new Date("2026-12-05") }),
                user({ userId: "3", tenantId: "t3", name: "Caio", accessCount: 5 }),
            ],
        );

        expect(result.map((item) => item.name)).toEqual(["Zeta", "Beta", "Alfa"]);
        expect(result[0]).toMatchObject({ accessCount: 5, leadActionsCount: 2, lastActivityAt: new Date("2026-12-05") });
        expect(result[0].users.map((item) => item.name)).toEqual(["Bia", "Ana"]);
        expect(result[0].users[0]).not.toHaveProperty("tenantId");
        expect(result[2]).toMatchObject({ accessCount: 0, users: [], lastActivityAt: null });
    });
});

describe("sortAnalystsByActivity", () => {
    it("ordena por acessos, depois movimentações, depois nome", () => {
        const sorted = sortAnalystsByActivity([
            analyst({ analystId: "1", name: "Carla", accessCount: 2, leadActionsCount: 1 }),
            analyst({ analystId: "2", name: "Bruno", accessCount: 5 }),
            analyst({ analystId: "3", name: "Ana", accessCount: 2, leadActionsCount: 1 }),
            analyst({ analystId: "4", name: "Davi", accessCount: 2, leadActionsCount: 7 }),
            analyst({ analystId: "5", name: "Eva" }),
        ]);

        expect(sorted.map((item) => item.name)).toEqual(["Bruno", "Davi", "Ana", "Carla", "Eva"]);
    });

    it("não altera o array recebido", () => {
        const input = [analyst({ name: "B" }), analyst({ name: "A", accessCount: 1 })];

        sortAnalystsByActivity(input);

        expect(input.map((item) => item.name)).toEqual(["B", "A"]);
    });
});
