import { publishLeadEvent } from "../../../../shared/events/lead-events";
import { leadAssignmentRepository } from "../../../leads/repositories/lead-assignment.repository";
import { leadNoteRepository } from "../../../leads/repositories/lead-note.repository";
import { leadRepository } from "../../../leads/repositories/lead.repository";
import { webWidgetIntegrationRepository } from "../repositories/web-widget-integration.repository";
import { webWidgetLogRepository } from "../repositories/web-widget-log.repository";
import type {
    WebWidgetIntegration,
    WebWidgetSubmissionPayload,
} from "../types/web-widget-integration.types";
import { claimSubmission } from "./repeat-submission-guard";
import { resolveGclid, resolveTrafficSource } from "./traffic-source";

// Junta as respostas dos campos de mensagem parametrizados num texto único, pra manter o
// log num só campo de texto (WebWidgetLog.message) — usa o label configurado quando
// encontra a config do tenant (widget habilitado com essa publicKey); cai pra chave crua
// como fallback (ex.: publicKey desabilitada/inválida, integration null aqui).
const formatMessageAnswers = (
    answers: Record<string, string> | undefined,
    integration: WebWidgetIntegration | null,
): string | null => {
    if (!answers) {
        return null;
    }

    const entries = Object.entries(answers).filter(([, value]) => value.trim().length > 0);

    if (entries.length === 0) {
        return null;
    }

    const labelByKey = new Map(integration?.messageFields.map((field) => [field.key, field.label]) ?? []);

    return entries.map(([key, value]) => `${labelByKey.get(key) ?? key}: ${value}`).join(" | ");
};

// Processa uma submissão do widget público. Nunca lança — toda falha vira um WebWidgetLog
// com status FAILED em vez de derrubar a requisição, mesmo princípio de
// business-rules.md > Integração Meta Lead Ads ("nenhum Lead deverá ser descartado sem
// registro") aplicado aqui a uma origem de Lead diferente.
const processSubmission = async (payload: WebWidgetSubmissionPayload): Promise<void> => {
    const integration = await webWidgetIntegrationRepository.findByPublicKey(payload.publicKey);
    const message = formatMessageAnswers(payload.messageAnswers, integration);

    const log = await webWidgetLogRepository.createReceived({
        tenantId: integration?.tenantId ?? null,
        pageUrl: payload.pageUrl ?? null,
        referrer: payload.referrer ?? null,
        utmSource: payload.utmSource ?? null,
        utmMedium: payload.utmMedium ?? null,
        utmCampaign: payload.utmCampaign ?? null,
        utmTerm: payload.utmTerm ?? null,
        utmContent: payload.utmContent ?? null,
        message,
        rawPayload: payload,
    });

    // Honeypot: campo oculto que só um bot preencheria. Registra e descarta silenciosamente
    // — não deve revelar ao chamador que a submissão foi identificada como spam.
    if (payload.website) {
        await webWidgetLogRepository.markFailed(log.id, "Spam detectado (honeypot preenchido).");

        return;
    }

    if (!integration) {
        await webWidgetLogRepository.markFailed(
            log.id,
            "Nenhum widget habilitado encontrado para a chave pública informada.",
        );

        return;
    }

    if (!integration.defaultResponsibleUserId) {
        await webWidgetLogRepository.markFailed(
            log.id,
            "Widget habilitado, mas incompleto: falta defaultResponsibleUserId.",
        );

        return;
    }

    // Mesmo formulário de novo em menos de 2 minutos: fica registrado como DUPLICATE,
    // sem criar outro Lead.
    if (!claimSubmission({ tenantId: integration.tenantId, name: payload.name, email: payload.email, phone: payload.phone })) {
        const sameLead = payload.email
            ? await leadRepository.findByTenantAndEmail(integration.tenantId, payload.email)
            : null;

        await webWidgetLogRepository.markDuplicate(log.id, sameLead?.id ?? null);

        return;
    }

    const existingLead = payload.email
        ? await leadRepository.findByTenantAndEmail(integration.tenantId, payload.email)
        : null;

    if (existingLead) {
        if (integration.duplicateStrategy === "UPDATE") {
            await leadRepository.updateContactInfo(existingLead.id, {
                name: payload.name,
                ...(payload.email ? { email: payload.email } : {}),
                ...(payload.phone ? { phone: payload.phone } : {}),
            });
        }

        await webWidgetLogRepository.markDuplicate(log.id, existingLead.id);

        return;
    }

    // Distribuição rotativa entre os Vendedores ativos do tenant (feature "parâmetros" do
    // Analista) — cai em defaultResponsibleUserId só se não houver nenhum vendedor
    // cadastrado ainda, ver lead-assignment.repository.ts.
    const responsibleUserId = await leadAssignmentRepository.getNextResponsibleUserId(
        integration.tenantId,
        integration.defaultResponsibleUserId,
    );

    // Sem UTM, a Fonte é deduzida do clique (gclid/fbclid) ou do site de origem (referrer).
    const trafficSource = resolveTrafficSource(
        {
            utmSource: payload.utmSource,
            utmMedium: payload.utmMedium,
            utmCampaign: payload.utmCampaign,
            utmTerm: payload.utmTerm,
            utmContent: payload.utmContent,
        },
        payload.pageUrl,
        payload.referrer,
    );

    // changedByUserId nulo: lead criado pela integração, sem usuário autenticado por trás.
    // A mensagem do formulário vira a primeira observação do histórico do Lead (sem autor).
    const lead = await leadRepository.create(
        {
            tenantId: integration.tenantId,
            responsibleUserId,
            name: payload.name,
            email: payload.email,
            phone: payload.phone,
            ...trafficSource,
            gclid: resolveGclid(payload.gclid, payload.pageUrl),
        },
        null,
    );

    if (message) {
        await leadNoteRepository.create({
            tenantId: integration.tenantId,
            leadId: lead.id,
            authorUserId: null,
            content: `Mensagem enviada pelo site:\n${message}`,
        });
    }

    await webWidgetLogRepository.markProcessed(log.id, lead.id);
    // Depois do log PROCESSED: é ele que define a Origem "Site" do Lead.
    publishLeadEvent({ type: "LeadCreated", tenantId: integration.tenantId, leadId: lead.id });
};

export const webWidgetLeadService = {
    processSubmission,
};
