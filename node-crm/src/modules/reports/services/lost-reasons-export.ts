import ExcelJS from "exceljs";

import type { LostReasonsReport } from "../types/lost-reasons-report.types";

export type LostReasonsExportContext = {
    tenantName: string;
    exportedByName: string;
    sellerName: string;
};

const CURRENCY_FORMAT = '"R$" #,##0.00';
const BRAZIL_TIME_ZONE = "America/Sao_Paulo";

const formatDay = (isoDay: string): string => isoDay.split("-").reverse().join("/");

const formatDateTime = (date: Date): string =>
    date.toLocaleString("pt-BR", { timeZone: BRAZIL_TIME_ZONE }).replace(",", "");

const addInfoBlock = (sheet: ExcelJS.Worksheet, report: LostReasonsReport, context: LostReasonsExportContext) => {
    const rows: [string, string][] = [
        ["Cliente:", context.tenantName],
        ["Período:", `${formatDay(report.startDate)} a ${formatDay(report.endDate)}`],
        ["Vendedor:", context.sellerName],
        ["Exportado por:", context.exportedByName],
        ["Data:", formatDateTime(new Date())],
    ];

    rows.forEach(([label, value]) => {
        const row = sheet.addRow([label, value]);
        row.getCell(1).font = { bold: true };
    });
    sheet.addRow([]);
};

const addTable = (sheet: ExcelJS.Worksheet, headers: string[], rows: (string | number)[][]) => {
    const header = sheet.addRow(headers);
    header.font = { bold: true };
    header.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE3F2FD" } };
    });
    rows.forEach((row) => sheet.addRow(row));
};

// Planilha do relatório de motivos de perda: "Resumo" (um motivo por linha) e "Leads perdidos"
// (cada lead com vendedor, motivo, valor e data da perda), com os mesmos filtros da tela.
export const buildLostReasonsWorkbook = async (
    report: LostReasonsReport,
    context: LostReasonsExportContext,
): Promise<ExcelJS.Buffer> => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "CRM CMB";
    workbook.created = new Date();

    const summary = workbook.addWorksheet("Resumo");
    addInfoBlock(summary, report, context);
    addTable(
        summary,
        ["Motivo", "Quantidade", "% dos perdidos", "Valor perdido"],
        report.reasons.map((row) => [row.reason, row.count, row.percent / 100, row.value]),
    );
    const totalRow = summary.addRow(["Total", report.totalLost, report.totalLost > 0 ? 1 : 0, report.totalValue]);
    totalRow.font = { bold: true };
    summary.getColumn(1).width = 40;
    summary.getColumn(2).width = 14;
    summary.getColumn(3).width = 16;
    summary.getColumn(3).numFmt = "0.0%";
    summary.getColumn(4).width = 18;
    summary.getColumn(4).numFmt = CURRENCY_FORMAT;

    const detail = workbook.addWorksheet("Leads perdidos");
    addInfoBlock(detail, report, context);
    addTable(
        detail,
        ["Nome", "E-mail", "Telefone", "Vendedor", "Motivo", "Valor", "Data da perda"],
        report.leads.map((lead) => [
            lead.name,
            lead.email ?? "",
            lead.phone ?? "",
            lead.sellerName,
            lead.reason,
            lead.value,
            formatDateTime(lead.lostAt),
        ]),
    );
    [30, 30, 18, 24, 36, 16, 20].forEach((width, index) => {
        detail.getColumn(index + 1).width = width;
    });
    detail.getColumn(6).numFmt = CURRENCY_FORMAT;

    return workbook.xlsx.writeBuffer();
};
