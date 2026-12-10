import type { LeadIndicatorSource } from "../../leads/repositories/lead-indicators.repository";
import { computeOpportunityIndicators } from "./opportunity-indicators";

const NOW = new Date("2026-12-10T15:00:00.000Z"); // 12h em Brasília
const HOUR = 60 * 60 * 1000;
const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR);
const ahead = (hours: number) => new Date(NOW.getTime() + hours * HOUR);
const PERIOD = { start: ago(14 * 24), endExclusive: ahead(1) };

const lead = (id: string, history: [string, Date][], extra: Partial<LeadIndicatorSource> = {}): LeadIndicatorSource => ({
    id,
    status: history[history.length - 1]![0] as LeadIndicatorSource["status"],
    responsibleUserId: "u1",
    createdAt: history[0]![1],
    history: history.map(([toStatus, changedAt]) => ({ toStatus: toStatus as LeadIndicatorSource["status"], changedAt })),
    notes: [],
    activities: [],
    ...extra,
});

const pending = (dueDate: Date, createdAt = ago(100)) => ({ status: "PENDING", dueDate, createdAt, updatedAt: createdAt });

const run = (leads: LeadIndicatorSource[]) => computeOpportunityIndicators(leads, PERIOD, NOW);

describe("computeOpportunityIndicators", () => {
    it("Sem contato conta em 'sem atividades'", () => {
        expect(run([lead("a", [["SEM_CONTATO", ago(2)]])]).withoutActivities).toMatchObject({ current: 1, leadIds: ["a"] });
    });

    it("Não atende há mais de 48h sem nada vira esquecido; com menos de 48h, não", () => {
        const result = run([
            lead("velho", [["SEM_CONTATO", ago(100)], ["NAO_ATENDE", ago(50)]]),
            lead("recente", [["SEM_CONTATO", ago(100)], ["NAO_ATENDE", ago(10)]]),
        ]);

        expect(result.forgotten.leadIds).toEqual(["velho"]);
    });

    it("observação ou atividade recente tira o lead de esquecido", () => {
        const result = run([
            lead("com-obs", [["SEM_CONTATO", ago(100)], ["NAO_ATENDE", ago(60)]], { notes: [{ createdAt: ago(5) }] }),
            lead("com-ativ", [["SEM_CONTATO", ago(100)], ["NAO_ATENDE", ago(60)]], { activities: [pending(ahead(30), ago(3))] }),
        ]);

        expect(result.forgotten.current).toBe(0);
    });

    it("Em andamento parado não conta como esquecido (regra só para Não atende)", () => {
        expect(run([lead("x", [["SEM_CONTATO", ago(100)], ["EM_ANDAMENTO", ago(90)]])]).forgotten.current).toBe(0);
    });

    it("separa atividades atrasadas, de hoje e futuras", () => {
        const result = run([
            lead("atrasada", [["NAO_ATENDE", ago(5)]], { activities: [pending(ago(1))] }),
            lead("hoje", [["NAO_ATENDE", ago(5)]], { activities: [pending(ahead(3))] }),
            lead("futura", [["NAO_ATENDE", ago(5)]], { activities: [pending(ahead(30))] }),
        ]);

        expect(result.overdueActivities.leadIds).toEqual(["atrasada"]);
        expect(result.activitiesToday.leadIds).toEqual(["hoje"]);
        expect(result.upcomingActivities.leadIds).toEqual(["futura"]);
    });

    it("atividade concluída não conta, e lead fechado não é oportunidade", () => {
        const done = { status: "COMPLETED", dueDate: ago(1), createdAt: ago(10), updatedAt: ago(2) };
        const result = run([
            lead("concluida", [["NAO_ATENDE", ago(5)]], { activities: [done] }),
            lead("vendido", [["SEM_CONTATO", ago(50)], ["VENDIDO", ago(1)]], { activities: [pending(ago(1))] }),
        ]);

        expect(result.overdueActivities.current).toBe(0);
        expect(result.withoutActivities.current).toBe(0);
    });

    it("compara com o estado no fim do período anterior, reconstruído pelo histórico", () => {
        const result = run([
            // Estava em Sem contato no início do período e saiu depois.
            lead("saiu", [["SEM_CONTATO", ago(20 * 24)], ["NAO_ATENDE", ago(24)]]),
            // Entrou agora.
            lead("novo", [["SEM_CONTATO", ago(2)]]),
        ]);

        expect(result.withoutActivities).toMatchObject({ current: 1, previous: 1 });
    });

    it("novas oportunidades: criados no período x período anterior de mesmo tamanho", () => {
        const result = run([
            lead("agora1", [["SEM_CONTATO", ago(24)]]),
            lead("agora2", [["SEM_CONTATO", ago(48)]]),
            lead("antes", [["SEM_CONTATO", ago(20 * 24)]]),
        ]);

        expect(result.newOpportunities).toMatchObject({ current: 2, previous: 1 });
    });
});

describe("computeOpportunityIndicators — status sem histórico", () => {
    it("usa o status atual do lead quando não há mudança registrada depois do instante", () => {
        const semHistoricoDoFechamento = lead("x", [["SEM_CONTATO", ago(500)]], { status: "PERDIDO" });

        expect(run([semHistoricoDoFechamento]).withoutActivities.current).toBe(0);
    });
});
