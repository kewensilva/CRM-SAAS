import { emailConfig } from "../../../config/email";
import { NotFoundError } from "../../../shared/errors";
import type { UpdateSettingsDTO } from "../dto/update-settings.dto";
import { settingsRepository } from "../repositories/settings.repository";
import type { PublicSettings, Settings, SupportEmailSettings } from "../types/settings.types";

const findOrFail = async (tenantId: string): Promise<Settings> => {
    const settings = await settingsRepository.findByTenant(tenantId);

    if (!settings) {
        throw new NotFoundError("Configurações não encontradas para este tenant.");
    }

    return settings;
};

const withoutSupportEmail = ({ supportEmail: _supportEmail, ...settings }: Settings): PublicSettings => settings;

const toSupportEmailSettings = (settings: Settings): SupportEmailSettings => ({
    supportEmail: settings.supportEmail,
    defaultEmail: emailConfig.supportTicketEmail,
});

const getByTenant = async (tenantId: string): Promise<PublicSettings> => withoutSupportEmail(await findOrFail(tenantId));

const updateByTenant = async (tenantId: string, data: UpdateSettingsDTO): Promise<PublicSettings> => {
    await findOrFail(tenantId);

    return withoutSupportEmail(await settingsRepository.updateByTenant(tenantId, data));
};

const getSupportEmail = async (tenantId: string): Promise<SupportEmailSettings> =>
    toSupportEmailSettings(await findOrFail(tenantId));

// null = volta para o atendimento padrão da CMB.
const updateSupportEmail = async (tenantId: string, supportEmail: string | null): Promise<SupportEmailSettings> => {
    await findOrFail(tenantId);

    return toSupportEmailSettings(await settingsRepository.updateSupportEmail(tenantId, supportEmail));
};

export const settingsService = {
    getByTenant,
    updateByTenant,
    getSupportEmail,
    updateSupportEmail,
};
