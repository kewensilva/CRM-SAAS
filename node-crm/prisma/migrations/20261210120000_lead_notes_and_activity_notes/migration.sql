-- Observações do Lead viram histórico (uma linha por observação) e a atividade ganha observação.
-- Ordem importa: cria lead_notes, copia as observações existentes do campo único leads.notes
-- e só então remove a coluna — nenhuma observação se perde.

-- CreateTable
CREATE TABLE "lead_notes" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "author_user_id" UUID,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lead_notes_tenant_id_idx" ON "lead_notes"("tenant_id");

-- CreateIndex
CREATE INDEX "lead_notes_lead_id_created_at_idx" ON "lead_notes"("lead_id", "created_at");

-- AddForeignKey
ALTER TABLE "lead_notes" ADD CONSTRAINT "lead_notes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_notes" ADD CONSTRAINT "lead_notes_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_notes" ADD CONSTRAINT "lead_notes_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Copia a observação atual de cada lead como o primeiro item do histórico, com a data de
-- criação do lead e sem autor (não se sabe quem escreveu).
INSERT INTO "lead_notes" ("id", "tenant_id", "lead_id", "author_user_id", "content", "created_at")
SELECT gen_random_uuid(), "tenant_id", "id", NULL, "notes", "created_at"
FROM "leads"
WHERE "notes" IS NOT NULL AND btrim("notes") <> '';

-- AlterTable
ALTER TABLE "leads" DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "activities" ADD COLUMN "notes" TEXT;
