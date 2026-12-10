import { Component, computed, input, output } from '@angular/core';

import { StageChannelTables } from '../../../../models/dashboard.model';
import { Lead, LeadStatus } from '../../../../models/lead.model';

// leads só existe quando a tabela é montada a partir dos leads (Dashboard do cliente) — aí a
// linha abre a lista. No Painel do Dono as contagens já chegam prontas do servidor.
type Row = { label: string; count: number; qualified: number; won: number; lost: number; leads?: Lead[] };

const QUALIFIED: LeadStatus[] = ['EM_ANDAMENTO', 'VENDIDO', 'PERDIDO'];
const STAGES: { status: LeadStatus; label: string }[] = [
  { status: 'SEM_CONTATO', label: 'Sem contato' },
  { status: 'NAO_ATENDE', label: 'Não atende' },
  { status: 'EM_ANDAMENTO', label: 'Em andamento' },
  { status: 'VENDIDO', label: 'Vendido' },
  { status: 'PERDIDO', label: 'Perdido' },
];
const NOT_INFORMED = 'Não informado';

const toRow = (label: string, leads: Lead[]): Row => ({
  label,
  leads,
  count: leads.length,
  qualified: leads.filter((lead) => QUALIFIED.includes(lead.status)).length,
  won: leads.filter((lead) => lead.status === 'VENDIDO').length,
  lost: leads.filter((lead) => lead.status === 'PERDIDO').length,
});

// "google" / "Google " → "Google": a Fonte chega do jeito que a UTM foi escrita.
const channelName = (lead: Lead): string => {
  const source = lead.utmSource?.trim().toLowerCase();

  return source ? source.charAt(0).toUpperCase() + source.slice(1) : NOT_INFORMED;
};

// Tabelas ETAPAS (colunas do quadro de leads) e CANAIS (Fonte/UTM do lead), com Leads, LQ
// (qualificados), Ganhos e Perdidos — sobre os leads filtrados do Dashboard ou, no Painel do
// Dono, com as contagens prontas em "tables".
@Component({
  selector: 'app-stage-channel-tables',
  standalone: true,
  templateUrl: './stage-channel-tables.component.html',
  styleUrl: './stage-channel-tables.component.scss',
})
export class StageChannelTablesComponent {
  readonly leads = input<Lead[]>([]);
  readonly tables = input<StageChannelTables | null>(null);
  readonly selected = output<{ title: string; leads: Lead[] }>();

  readonly stageRows = computed<Row[]>(() => {
    const tables = this.tables();

    return tables
      ? tables.stages.map((row) => ({ ...row, count: row.leads, leads: undefined }))
      : STAGES.map(({ status, label }) => toRow(label, this.leads().filter((lead) => lead.status === status)));
  });

  readonly channelRows = computed<Row[]>(() => {
    const tables = this.tables();

    if (tables) {
      return tables.channels.map((row) => ({ ...row, count: row.leads, leads: undefined }));
    }

    const groups = new Map<string, Lead[]>();

    for (const lead of this.leads()) {
      const name = channelName(lead);
      groups.set(name, [...(groups.get(name) ?? []), lead]);
    }

    return [...groups.entries()]
      .map(([name, leads]) => toRow(name, leads))
      .sort(
        (a, b) =>
          Number(a.label === NOT_INFORMED) - Number(b.label === NOT_INFORMED) || b.count - a.count,
      );
  });

  open(prefix: string, row: Row): void {
    if (row.leads?.length) {
      this.selected.emit({ title: `${prefix}: ${row.label}`, leads: row.leads });
    }
  }
}
