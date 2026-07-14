-- AlterTable
ALTER TABLE "users"
ADD COLUMN "academicEmail" TEXT,
ADD COLUMN "academicEmailVerifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "academic_email_verifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_email_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_academicEmail_key" ON "users"("academicEmail");
CREATE UNIQUE INDEX "academic_email_verifications_userId_key" ON "academic_email_verifications"("userId");
CREATE UNIQUE INDEX "academic_email_verifications_email_key" ON "academic_email_verifications"("email");
CREATE UNIQUE INDEX "academic_email_verifications_tokenHash_key" ON "academic_email_verifications"("tokenHash");
CREATE INDEX "academic_email_verifications_expiresAt_idx" ON "academic_email_verifications"("expiresAt");

-- AddForeignKey
ALTER TABLE "academic_email_verifications"
ADD CONSTRAINT "academic_email_verifications_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
