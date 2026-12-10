export type CreateSupportTicketDTO = {
    type: "ERRO" | "SOLICITACAO";
    title: string;
    message: string;
};
