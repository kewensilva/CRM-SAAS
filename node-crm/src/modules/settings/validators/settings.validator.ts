import { z } from "zod";

const hexColor = z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida — use o formato hexadecimal, ex: #1A2B3C.");

export const updateSettingsSchema = z.object({
    logoUrl: z.string().trim().url("URL inválida.").optional(),
    primaryColor: hexColor.optional(),
    secondaryColor: hexColor.optional(),
});

// Vazio ("" ou null) = sem e-mail próprio: os chamados vão para o atendimento padrão da CMB.
export const updateSupportEmailSchema = z.object({
    supportEmail: z
        .union([z.literal(""), z.null(), z.string().trim().toLowerCase().pipe(z.email("E-mail inválido."))])
        .transform((value) => value || null),
});
