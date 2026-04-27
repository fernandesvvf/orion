-- AlterTable: add userId to conversations
ALTER TABLE "conversations" ADD COLUMN "user_id" TEXT;

-- CreateForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "conversations_user_id_idx" ON "conversations"("user_id");