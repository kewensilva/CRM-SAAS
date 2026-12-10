import { leadNoteRepository } from "../repositories/lead-note.repository";
import { leadRepository } from "../repositories/lead.repository";
import { leadService } from "./lead.service";

jest.mock("../repositories/lead.repository");
jest.mock("../repositories/lead-note.repository");
jest.mock("../../companies/repositories/company.repository");
jest.mock("../../../shared/events/lead-events");

const leads = jest.mocked(leadRepository);
const notes = jest.mocked(leadNoteRepository);

const leadOf = (status: string, responsibleUserId: string) => ({ id: "lead-1", tenantId: "t1", status, responsibleUserId }) as never;

beforeEach(() => jest.resetAllMocks());

describe("observações do lead", () => {
    it("cada salvar cria um item novo com o autor", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadOf("NAO_ATENDE", "vendedor-1"));
        notes.create.mockResolvedValue({ id: "n1" } as never);

        await leadService.addNote("lead-1", "t1", "Cliente pediu retorno amanhã", "vendedor-1", "USER");

        expect(notes.create).toHaveBeenCalledWith({
            tenantId: "t1",
            leadId: "lead-1",
            authorUserId: "vendedor-1",
            content: "Cliente pediu retorno amanhã",
        });
    });

    it("vendedor não vê nem escreve em lead de outro vendedor", async () => {
        leads.findByIdAndTenant.mockResolvedValue(leadOf("EM_ANDAMENTO", "vendedor-2"));

        await expect(leadService.addNote("lead-1", "t1", "x", "vendedor-1", "USER")).rejects.toThrow("Lead não encontrado");
        await expect(leadService.listNotes("lead-1", "t1", "vendedor-1", "USER")).rejects.toThrow("Lead não encontrado");
        expect(notes.create).not.toHaveBeenCalled();
    });

    it("lead de outro tenant não é encontrado", async () => {
        leads.findByIdAndTenant.mockResolvedValue(null);

        await expect(leadService.listNotes("lead-1", "outro-tenant", "admin", "TENANT_ADMIN")).rejects.toThrow("Lead não encontrado");
    });
});
