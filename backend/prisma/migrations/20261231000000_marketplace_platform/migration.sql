-- Marketplace platform: account management, tutor documents, assignments,
-- notifications, audit trail, finance ledger, payments and content.
--
-- Additive. The only change to existing values is two enum labels being
-- RENAMED in place (NEW -> PENDING, CONTACTED -> REVIEWING), which keeps every
-- stored row pointing at the same status.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TYPE "TutorRequestStatus" RENAME VALUE 'NEW' TO 'PENDING';
ALTER TYPE "TutorRequestStatus" RENAME VALUE 'CONTACTED' TO 'REVIEWING';
ALTER TYPE "TutorRequestStatus" ADD VALUE 'MATCHING' AFTER 'REVIEWING';
ALTER TYPE "TutorRequestStatus" ADD VALUE 'TUTOR_ASSIGNED' AFTER 'MATCHING';
ALTER TYPE "TutorRequestStatus" ADD VALUE 'ACCEPTED' AFTER 'TUTOR_ASSIGNED';

CREATE TYPE "AccountType" AS ENUM ('STUDENT', 'PARENT', 'TUTOR');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "QualificationLevel" AS ENUM ('HIGH_SCHOOL', 'DIPLOMA', 'BACHELOR', 'MASTER', 'DOCTORATE');
CREATE TYPE "TutorGender" AS ENUM ('FEMALE', 'MALE');
CREATE TYPE "DocumentKind" AS ENUM ('ACADEMIC_RECORD', 'TRANSCRIPT', 'CERTIFICATE', 'IDENTIFICATION', 'OTHER');
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
CREATE TYPE "AssignmentStatus" AS ENUM ('OFFERED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED', 'WITHDRAWN');
CREATE TYPE "AuthTokenPurpose" AS ENUM ('PASSWORD_RESET', 'EMAIL_VERIFICATION');
CREATE TYPE "LedgerType" AS ENUM ('CLIENT_PAYMENT', 'TUTOR_COMMISSION', 'TUTOR_EARNING', 'TUTOR_PAYOUT', 'REFUND', 'EXPENSE');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'PAID', 'REJECTED', 'CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');

CREATE TABLE "tutor_documents" (
    "id" UUID NOT NULL,
    "tutorProfileId" UUID NOT NULL,
    "kind" "DocumentKind" NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "originalName" VARCHAR(200) NOT NULL,
    "storageKey" VARCHAR(120) NOT NULL,
    "mimeType" VARCHAR(80) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "reviewNote" VARCHAR(500),
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tutor_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "child_profiles" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "educationLevel" VARCHAR(60) NOT NULL,
    "grade" VARCHAR(40),
    "learningNotes" VARCHAR(1000),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "child_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tutor_assignments" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "tutorProfileId" UUID NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'OFFERED',
    "activeRequestId" UUID,
    "message" VARCHAR(1000),
    "declineReason" VARCHAR(500),
    "assignedById" UUID,
    "respondedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tutor_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "request_events" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "fromStatus" "TutorRequestStatus",
    "toStatus" "TutorRequestStatus" NOT NULL,
    "note" VARCHAR(500),
    "actorId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "purpose" "AuthTokenPurpose" NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" VARCHAR(60) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "body" VARCHAR(500) NOT NULL,
    "link" VARCHAR(300),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "actorEmail" VARCHAR(320),
    "action" VARCHAR(80) NOT NULL,
    "entityType" VARCHAR(60) NOT NULL,
    "entityId" VARCHAR(64),
    "metadata" JSONB,
    "ip" VARCHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ledger_entries" (
    "id" UUID NOT NULL,
    "type" "LedgerType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "method" VARCHAR(60),
    "externalRef" VARCHAR(120),
    "note" VARCHAR(500),
    "requestId" UUID,
    "tutorProfileId" UUID,
    "reversalOfId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payout_requests" (
    "id" UUID NOT NULL,
    "tutorProfileId" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "note" VARCHAR(500),
    "decisionNote" VARCHAR(500),
    "decidedById" UUID,
    "decidedAt" TIMESTAMP(3),
    "ledgerEntryId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_intents" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "txRef" VARCHAR(80) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "checkoutUrl" VARCHAR(600),
    "ledgerEntryId" UUID,
    "createdById" UUID,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_intents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contact_messages" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "phone" VARCHAR(20),
    "topic" VARCHAR(60) NOT NULL,
    "message" VARCHAR(2000) NOT NULL,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "faqs" (
    "id" UUID NOT NULL,
    "category" VARCHAR(60) NOT NULL,
    "question" VARCHAR(300) NOT NULL,
    "answer" VARCHAR(3000) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faqs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "excerpt" VARCHAR(300) NOT NULL,
    "body" VARCHAR(30000) NOT NULL,
    "metaTitle" VARCHAR(70),
    "metaDescription" VARCHAR(170),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "page_contents" (
    "id" UUID NOT NULL,
    "path" VARCHAR(200) NOT NULL,
    "metaTitle" VARCHAR(70),
    "metaDescription" VARCHAR(170),
    "heading" VARCHAR(160),
    "body" VARCHAR(8000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_contents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "tutor_documents_storageKey_key" ON "tutor_documents"("storageKey");
CREATE INDEX "tutor_documents_tutorProfileId_idx" ON "tutor_documents"("tutorProfileId");
CREATE INDEX "child_profiles_userId_idx" ON "child_profiles"("userId");
CREATE UNIQUE INDEX "tutor_assignments_activeRequestId_key" ON "tutor_assignments"("activeRequestId");
CREATE INDEX "tutor_assignments_requestId_idx" ON "tutor_assignments"("requestId");
CREATE INDEX "tutor_assignments_tutorProfileId_status_idx" ON "tutor_assignments"("tutorProfileId", "status");
CREATE INDEX "request_events_requestId_createdAt_idx" ON "request_events"("requestId", "createdAt");
CREATE UNIQUE INDEX "auth_tokens_tokenHash_key" ON "auth_tokens"("tokenHash");
CREATE INDEX "auth_tokens_userId_purpose_idx" ON "auth_tokens"("userId", "purpose");
CREATE INDEX "notifications_userId_readAt_createdAt_idx" ON "notifications"("userId", "readAt", "createdAt");
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");
CREATE UNIQUE INDEX "ledger_entries_reversalOfId_key" ON "ledger_entries"("reversalOfId");
CREATE INDEX "ledger_entries_occurredAt_idx" ON "ledger_entries"("occurredAt");
CREATE INDEX "ledger_entries_type_currency_idx" ON "ledger_entries"("type", "currency");
CREATE INDEX "ledger_entries_tutorProfileId_idx" ON "ledger_entries"("tutorProfileId");
CREATE INDEX "ledger_entries_requestId_idx" ON "ledger_entries"("requestId");
CREATE UNIQUE INDEX "payout_requests_ledgerEntryId_key" ON "payout_requests"("ledgerEntryId");
CREATE INDEX "payout_requests_status_idx" ON "payout_requests"("status");
CREATE INDEX "payout_requests_tutorProfileId_idx" ON "payout_requests"("tutorProfileId");
CREATE UNIQUE INDEX "payment_intents_txRef_key" ON "payment_intents"("txRef");
CREATE UNIQUE INDEX "payment_intents_ledgerEntryId_key" ON "payment_intents"("ledgerEntryId");
CREATE INDEX "payment_intents_requestId_idx" ON "payment_intents"("requestId");
CREATE INDEX "contact_messages_handledAt_createdAt_idx" ON "contact_messages"("handledAt", "createdAt");
CREATE INDEX "faqs_published_category_sortOrder_idx" ON "faqs"("published", "category", "sortOrder");
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");
CREATE INDEX "articles_publishedAt_idx" ON "articles"("publishedAt");
CREATE UNIQUE INDEX "page_contents_path_key" ON "page_contents"("path");

ALTER TABLE "tutor_documents" ADD CONSTRAINT "tutor_documents_tutorProfileId_fkey" FOREIGN KEY ("tutorProfileId") REFERENCES "tutor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "child_profiles" ADD CONSTRAINT "child_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tutor_assignments" ADD CONSTRAINT "tutor_assignments_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "tutor_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tutor_assignments" ADD CONSTRAINT "tutor_assignments_tutorProfileId_fkey" FOREIGN KEY ("tutorProfileId") REFERENCES "tutor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "request_events" ADD CONSTRAINT "request_events_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "tutor_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "tutor_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_tutorProfileId_fkey" FOREIGN KEY ("tutorProfileId") REFERENCES "tutor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_reversalOfId_fkey" FOREIGN KEY ("reversalOfId") REFERENCES "ledger_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_tutorProfileId_fkey" FOREIGN KEY ("tutorProfileId") REFERENCES "tutor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "tutor_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Existing tables
-- IF NOT EXISTS: a development copy that already has the market prices and the
-- request wizard (see 20270103000000) has two of these columns and not a third.
ALTER TABLE "users"
    ADD COLUMN "accountType" "AccountType" NOT NULL DEFAULT 'STUDENT',
    ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN IF NOT EXISTS "countryCode" CHAR(2),
    ADD COLUMN "city" VARCHAR(120),
    ADD COLUMN "timezone" VARCHAR(64),
    ADD COLUMN "emailNotifications" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");

ALTER TABLE "subjects" ALTER COLUMN "description" TYPE VARCHAR(1000);

ALTER TABLE "tutor_requests"
    ADD COLUMN "childId" UUID,
    ADD COLUMN IF NOT EXISTS "countryCode" CHAR(2),
    ADD COLUMN "city" VARCHAR(120),
    ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "tutor_requests_tutorProfileId_idx" ON "tutor_requests"("tutorProfileId");
ALTER TABLE "tutor_requests" ADD CONSTRAINT "tutor_requests_childId_fkey" FOREIGN KEY ("childId") REFERENCES "child_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tutor_profiles"
    ADD COLUMN IF NOT EXISTS "hourlyRate" DECIMAL(10,2),
    ADD COLUMN "slug" VARCHAR(140),
    ADD COLUMN "countryCode" CHAR(2),
    ADD COLUMN "city" VARCHAR(120),
    ADD COLUMN "citySlug" VARCHAR(140),
    ADD COLUMN "currency" CHAR(3),
    ADD COLUMN "experienceYears" INTEGER,
    ADD COLUMN "qualificationLevel" "QualificationLevel",
    ADD COLUMN "gender" "TutorGender",
    ADD COLUMN "availableDays" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN "availableTimes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN "institution" VARCHAR(160),
    ADD COLUMN "fieldOfStudy" VARCHAR(160),
    ADD COLUMN "department" VARCHAR(160),
    ADD COLUMN "contactPhone" VARCHAR(20),
    ADD COLUMN "grade8Result" VARCHAR(60),
    ADD COLUMN "grade12Result" VARCHAR(60),
    ADD COLUMN "entranceExamResult" VARCHAR(60),
    ADD COLUMN "submittedAt" TIMESTAMP(3),
    ADD COLUMN "approvedAt" TIMESTAMP(3);

-- Slugs for tutors who are already public. A repeated or non-Latin name gets a
-- short id suffix, so the result is unique without inspecting other rows.
UPDATE "tutor_profiles" p
SET "slug" = CASE WHEN s.base = '' THEN 'tutor-' || left(p."id"::text, 8)
                  WHEN s.n > 1 THEN s.base || '-' || left(p."id"::text, 8)
                  ELSE s.base END
FROM (
    SELECT "id", base, row_number() OVER (PARTITION BY base ORDER BY "createdAt", "id") AS n
    FROM (SELECT "id", "createdAt",
                 trim(both '-' FROM regexp_replace(lower("displayName"), '[^a-z0-9]+', '-', 'g')) AS base
          FROM "tutor_profiles" WHERE "profileStatus" = 'APPROVED') b
) s
WHERE s."id" = p."id";
UPDATE "tutor_profiles" SET "approvedAt" = "updatedAt" WHERE "profileStatus" = 'APPROVED';

-- People who had already applied to teach are tutors, not students.
UPDATE "users" SET "accountType" = 'TUTOR'
WHERE "id" IN (SELECT "userId" FROM "tutor_profiles");
UPDATE "users" SET "role" = 'TUTOR'
WHERE "role" = 'CLIENT' AND "id" IN (SELECT "userId" FROM "tutor_profiles" WHERE "profileStatus" = 'APPROVED');

CREATE UNIQUE INDEX "tutor_profiles_slug_key" ON "tutor_profiles"("slug");
DROP INDEX IF EXISTS "tutor_profiles_profileStatus_idx";
CREATE INDEX "tutor_profiles_profileStatus_updatedAt_idx" ON "tutor_profiles"("profileStatus", "updatedAt");
CREATE INDEX "tutor_profiles_profileStatus_countryCode_citySlug_idx" ON "tutor_profiles"("profileStatus", "countryCode", "citySlug");
CREATE INDEX "tutor_profiles_profileStatus_currency_hourlyRate_idx" ON "tutor_profiles"("profileStatus", "currency", "hourlyRate");
CREATE INDEX "tutor_profiles_studentLevels_idx" ON "tutor_profiles" USING GIN ("studentLevels");
CREATE INDEX "tutor_profiles_displayName_trgm_idx" ON "tutor_profiles" USING GIN ("displayName" gin_trgm_ops);
CREATE INDEX "tutor_profiles_headline_trgm_idx" ON "tutor_profiles" USING GIN ("headline" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "tutor_profile_subjects_subjectId_idx" ON "tutor_profile_subjects"("subjectId");

-- Rules the application must not be able to break
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_amount_sign"
    CHECK (("reversalOfId" IS NULL AND "amount" > 0) OR ("reversalOfId" IS NOT NULL AND "amount" < 0));
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "tutor_assignments" ADD CONSTRAINT "tutor_assignments_active_matches_request"
    CHECK ("activeRequestId" IS NULL OR "activeRequestId" = "requestId");

CREATE FUNCTION "refuse_change_to_append_only"() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "ledger_entries_append_only" BEFORE UPDATE OR DELETE ON "ledger_entries"
    FOR EACH ROW EXECUTE FUNCTION "refuse_change_to_append_only"();
CREATE TRIGGER "audit_logs_append_only" BEFORE UPDATE OR DELETE ON "audit_logs"
    FOR EACH ROW EXECUTE FUNCTION "refuse_change_to_append_only"();
-- Row triggers do not fire for TRUNCATE, which would empty the tables silently.
CREATE TRIGGER "ledger_entries_no_truncate" BEFORE TRUNCATE ON "ledger_entries"
    FOR EACH STATEMENT EXECUTE FUNCTION "refuse_change_to_append_only"();
CREATE TRIGGER "audit_logs_no_truncate" BEFORE TRUNCATE ON "audit_logs"
    FOR EACH STATEMENT EXECUTE FUNCTION "refuse_change_to_append_only"();
