import type { LeadOwnerMetricsSource } from "../../leads/repositories/lead-owner-metrics.repository";
import { buildMonthlyTenantCards, buildStageChannelTables, computeMonthMetrics } from "./owner-tenant-metrics";

// Dezembro/2026 em Brasília: 01/12 03:00 UTC até 01/01 03:00 UTC.
const december = { start: new Date("2026-12-01T03:00:00Z"), endExclusive: new Date("2027-01-01T03:00:00Z") };
const november = { start: new Date("2026-11-01T03:00:00Z"), endExclusive: december.start };

const lead = (overrides: Partial<LeadOwnerMetricsSource>): LeadOwnerMetricsSource => ({
    tenantId: "t1",
    status: "SEM_CONTATO",
    utmSource: null,
    createdAt: new Date("2026-12-10T12:00:00Z"),
    updatedAt: new Date("2026-12-10T12:00:00Z"),
    budgetValue: null,
    dealValue: null,
    history: [],
    ...overrides,
});

describe("computeMonthMetrics", () => {
    it("conta leads pela data de entrada no horário de Brasília", () => {
        const leads = [
            lead({ createdAt: new Date("2026-12-01T02:59:00Z") }), // 30/11 23:59 em Brasília
            lead({ createdAt: new Date("2026-12-01T03:00:00Z") }),
            lead({ createdAt: new Date("2027-01-01T02:59:00Z") }), // 31/12 23:59 em Brasília
        ];

        expect(computeMonthMetrics(leads, december).leads).toBe(2);
        expect(computeMonthMetrics(leads, november).leads).toBe(1);
    });

    it("qualificado conta só no mês da primeira qualificação", () => {
        const sold = lead({
            status: "VENDIDO",
            createdAt: new Date("2026-11-02T12:00:00Z"),
            dealValue: 500,
            history: [
                { toStatus: "EM_ANDAMENTO", changedAt: new Date("2026-11-20T12:00:00Z") },
                { toStatus: "VENDIDO", changedAt: new Date("2026-12-03T12:00:00Z") },
            ],
        });

        expect(computeMonthMetrics([sold], november)).toMatchObject({ leads: 1, qualified: 1, won: 0 });
        expect(computeMonthMetrics([sold], december)).toMatchObject({ leads: 0, qualified: 0, won: 1, wonValue: 500 });
    });

    it("ganhos e perdidos pela data de fechamento, com valor da negociação ou orçado", () => {
        const leads = [
            lead({ status: "VENDIDO", dealValue: 0.1, budgetValue: 999, history: [{ toStatus: "VENDIDO", changedAt: new Date("2026-12-05T12:00:00Z") }] }),
            lead({ status: "VENDIDO", budgetValue: 0.2, history: [{ toStatus: "VENDIDO", changedAt: new Date("2026-12-06T12:00:00Z") }] }),
            lead({ status: "PERDIDO", dealValue: 150.5, history: [{ toStatus: "PERDIDO", changedAt: new Date("2026-12-07T12:00:00Z") }] }),
            lead({ status: "PERDIDO", budgetValue: 80, history: [{ toStatus: "PERDIDO", changedAt: new Date("2026-11-07T12:00:00Z") }] }),
        ];

        expect(computeMonthMetrics(leads, december)).toMatchObject({ won: 2, wonValue: 0.3, lost: 1, lostValue: 150.5, qualified: 3 });
    });

    it("lead fechado sem histórico usa a última atualização", () => {
        const old = lead({ status: "PERDIDO", createdAt: new Date("2026-10-01T12:00:00Z"), updatedAt: new Date("2026-12-02T12:00:00Z") });

        expect(computeMonthMetrics([old], december)).toMatchObject({ lost: 1, qualified: 1, leads: 0 });
    });
});

describe("buildMonthlyTenantCards", () => {
    it("separa empresas, traz o mês anterior e ordena por leads do mês", () => {
        const cards = buildMonthlyTenantCards(
            [
                { id: "t1", name: "Zeta", domain: "z", status: "ACTIVE" },
                { id: "t2", name: "Alfa", domain: "a", status: "ACTIVE" },
                { id: "t3", name: "Beta", domain: "b", status: "ACTIVE" },
            ],
            [lead({ tenantId: "t3" }), lead({ tenantId: "t1", createdAt: new Date("2026-11-10T12:00:00Z") })],
            december,
            november,
        );

        expect(cards.map((card) => card.name)).toEqual(["Beta", "Alfa", "Zeta"]);
        expect(cards[2]).toMatchObject({ current: { leads: 0 }, previous: { leads: 1 } });
    });
});

describe("buildStageChannelTables", () => {
    it("monta Etapas pelo status atual e Canais pela Fonte, com Não informado no fim", () => {
        const tables = buildStageChannelTables([
            lead({ utmSource: "google", status: "VENDIDO" }),
            lead({ utmSource: " Google ", status: "EM_ANDAMENTO" }),
            lead({ utmSource: null }),
            lead({ utmSource: "instagram", status: "PERDIDO" }),
        ]);

        expect(tables.stages.map((row) => row.leads)).toEqual([1, 0, 1, 1, 1]);
        expect(tables.channels).toEqual([
            { label: "Google", leads: 2, qualified: 2, won: 1, lost: 0 },
            { label: "Instagram", leads: 1, qualified: 1, won: 0, lost: 1 },
            { label: "Não informado", leads: 1, qualified: 0, won: 0, lost: 0 },
        ]);
    });
});
