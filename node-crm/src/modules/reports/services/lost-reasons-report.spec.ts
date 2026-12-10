import type { LostLeadSource } from "../../leads/repositories/lead-lost-report.repository";
import { buildReportPeriod } from "../../../shared/helpers/report-period";
import { buildLostReasonsReport } from "./lost-reasons-report";

const december = buildReportPeriod("2026-12-01", "2026-12-31");
const ana = { id: "ana", name: "Ana" };
const bruno = { id: "bruno", name: "Bruno" };

const lost = (overrides: Partial<LostLeadSource> & { reason?: string | null; value?: number | null; seller?: { id: string; name: string } }): LostLeadSource => {
    const { reason = "Preço", value = null, seller = ana, ...rest } = overrides;

    return {
        id: Math.random().toString(),
        name: "Lead",
        email: null,
        phone: null,
        status: "PERDIDO",
        updatedAt: new Date("2026-12-10T12:00:00Z"),
        budgetValue: null,
        history: [{ toStatus: "PERDIDO", changedAt: new Date("2026-12-10T12:00:00Z") }],
        responsible: seller,
        deal: { lostReason: reason, value, responsible: seller },
        ...rest,
    };
};

describe("buildLostReasonsReport", () => {
    it("agrupa por motivo, com %, valor e 'Não informado' no fim", () => {
        const report = buildLostReasonsReport(
            [
                lost({ reason: "Preço", value: 100 }),
                lost({ reason: " Preço ", value: 50.5 }),
                lost({ reason: "Concorrência" }),
                lost({ reason: null, deal: null, budgetValue: 30 }),
            ],
            december,
        );

        expect(report.totalLost).toBe(4);
        expect(report.totalValue).toBe(180.5);
        expect(report.reasons).toEqual([
            { reason: "Preço", count: 2, percent: 50, value: 150.5 },
            { reason: "Concorrência", count: 1, percent: 25, value: 0 },
            { reason: "Não informado", count: 1, percent: 25, value: 30 },
        ]);
    });

    it("conta pela data da perda no horário de Brasília", () => {
        const report = buildLostReasonsReport(
            [
                lost({ history: [{ toStatus: "PERDIDO", changedAt: new Date("2026-12-01T02:59:00Z") }] }),
                lost({ history: [{ toStatus: "PERDIDO", changedAt: new Date("2026-12-01T03:00:00Z") }] }),
                lost({ history: [], updatedAt: new Date("2027-01-01T03:00:00Z") }),
            ],
            december,
        );

        expect(report.totalLost).toBe(1);
    });

    it("filtra por vendedor sem tirar os outros vendedores da lista", () => {
        const report = buildLostReasonsReport(
            [lost({ seller: bruno, reason: "Prazo" }), lost({ seller: ana }), lost({ seller: ana })],
            december,
            "bruno",
        );

        expect(report.sellers).toEqual([ana, bruno]);
        expect(report.totalLost).toBe(1);
        expect(report.leads.map((lead) => lead.sellerName)).toEqual(["Bruno"]);
        expect(report.reasons).toEqual([{ reason: "Prazo", count: 1, percent: 100, value: 0 }]);
    });
});
