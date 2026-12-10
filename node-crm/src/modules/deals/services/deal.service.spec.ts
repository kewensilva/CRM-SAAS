import { publishLeadEvent } from "../../../shared/events/lead-events";
import { leadRepository } from "../../leads/repositories/lead.repository";
import { pipelineRepository } from "../../pipelines/repositories/pipeline.repository";
import { stageRepository } from "../../pipelines/repositories/stage.repository";
import { dealRepository } from "../repositories/deal.repository";
import { dealService } from "./deal.service";

jest.mock("../../../shared/events/lead-events");
jest.mock("../../leads/repositories/lead.repository");
jest.mock("../../pipelines/repositories/pipeline.repository");
jest.mock("../../pipelines/repositories/stage.repository");
jest.mock("../repositories/deal.repository");
jest.mock("../../companies/repositories/company.repository");
jest.mock("../../products/repositories/product.repository");
jest.mock("../../users/repositories/user.repository");
jest.mock("../../pipelines/services/pipeline.service");
jest.mock("../../pipelines/services/stage.service");

const leads = jest.mocked(leadRepository);
const deals = jest.mocked(dealRepository);

const leadWith = (status: string) =>
    ({ id: "lead-1", tenantId: "t1", status, companyId: "c1", responsibleUserId: "u1", budgetValue: null }) as never;

const move = (status: string, extra: Record<string, unknown> = {}) =>
    dealService.moveLeadStatus("lead-1", "t1", { status, ...extra } as never, "u1", "TENANT_ADMIN");

beforeEach(() => {
    jest.resetAllMocks();
    leads.updateStatus.mockImplementation(async (_id, _tenant, _from, to) => ({ status: to, budgetValue: null }) as never);
    jest.mocked(pipelineRepository.listByTenant).mockResolvedValue([{ id: "p1" }] as never);
    jest.mocked(stageRepository.listByPipeline).mockResolvedValue([{ id: "s1" }] as never);
    deals.createFinal.mockResolvedValue({ id: "d1", value: 900 } as never);
});

describe("dealService.moveLeadStatus — regras do quadro", () => {
    it("não deixa voltar para Sem contato depois de sair dele", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadWith("NAO_ATENDE"));

        await expect(move("SEM_CONTATO")).rejects.toThrow("não pode voltar");
        expect(leads.updateStatus).not.toHaveBeenCalled();
    });

    it("Não atende ⇄ Em andamento é livre nos dois sentidos", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadWith("EM_ANDAMENTO"));
        await expect(move("NAO_ATENDE")).resolves.toMatchObject({ leadStatus: "NAO_ATENDE" });

        leads.findByIdAndTenant.mockResolvedValue(leadWith("NAO_ATENDE"));
        await expect(move("EM_ANDAMENTO")).resolves.toMatchObject({ leadStatus: "EM_ANDAMENTO" });
    });

    it("vai direto de Sem contato para Vendido, sem passar por Em andamento", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadWith("SEM_CONTATO"));

        await expect(move("VENDIDO", { value: 900 })).resolves.toMatchObject({ leadStatus: "VENDIDO" });
        expect(deals.createFinal).toHaveBeenCalledWith(expect.objectContaining({ status: "WON" }), "u1");
        expect(publishLeadEvent).toHaveBeenCalledWith(expect.objectContaining({ status: "VENDIDO", value: 900 }));
    });

    it("vai direto de Não atende para Perdido", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadWith("NAO_ATENDE"));

        await expect(move("PERDIDO", { value: 0, lostReason: "Preço" })).resolves.toMatchObject({ leadStatus: "PERDIDO" });
        expect(deals.createFinal).toHaveBeenCalledWith(expect.objectContaining({ status: "LOST" }), "u1");
    });

    it("Vendido e Perdido continuam finais", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadWith("VENDIDO"));

        await expect(move("EM_ANDAMENTO")).rejects.toThrow("Lead já finalizado");
    });
});
