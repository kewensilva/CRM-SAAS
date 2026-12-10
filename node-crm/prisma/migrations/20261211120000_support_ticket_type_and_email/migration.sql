-- CreateEnum
CREATE TYPE "SupportTicketType" AS ENUM ('ERRO', 'SOLICITACAO');

-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "support_email" TEXT;

-- AlterTable
ALTER TABLE "support_tickets" ADD COLUMN     "type" "SupportTicketType" NOT NULL DEFAULT 'SOLICITACAO';
