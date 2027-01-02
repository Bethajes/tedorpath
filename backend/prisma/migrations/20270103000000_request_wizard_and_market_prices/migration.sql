-- The request wizard, homepage figures and a tutor price per market.
--
-- Everything is created only if it is missing. This was first written as six
-- migrations dated October 2026 on a branch that the marketplace migration did
-- not know about, so a development database may already have all of it. Databases
-- that never had it, including the live one, get it here.
--
-- Nothing converts between currencies, here or anywhere else.

CREATE TABLE IF NOT EXISTS "platform_stats" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "approvedTutors" INTEGER,
    "subjects" INTEGER,
    "universities" INTEGER,
    "countries" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_stats_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "platform_stats_singleton_id" CHECK ("id" = 'singleton'),
    CONSTRAINT "platform_stats_approvedTutors_positive" CHECK ("approvedTutors" IS NULL OR "approvedTutors" > 0),
    CONSTRAINT "platform_stats_subjects_positive" CHECK ("subjects" IS NULL OR "subjects" > 0),
    CONSTRAINT "platform_stats_universities_positive" CHECK ("universities" IS NULL OR "universities" > 0),
    CONSTRAINT "platform_stats_countries_positive" CHECK ("countries" IS NULL OR "countries" > 0)
);

CREATE TABLE IF NOT EXISTS "currencies" (
    "code" CHAR(3) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "symbol" VARCHAR(8) NOT NULL,
    "decimals" INTEGER NOT NULL DEFAULT 2,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("code"),
    CONSTRAINT "currencies_code_upper" CHECK ("code" = UPPER("code")),
    CONSTRAINT "currencies_decimals_range" CHECK ("decimals" BETWEEN 0 AND 4),
    CONSTRAINT "currencies_symbol_present" CHECK (LENGTH(BTRIM("symbol")) > 0)
);
CREATE TABLE IF NOT EXISTS "education_systems" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300),
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "education_systems_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "countries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" CHAR(2) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "currencyCode" CHAR(3) NOT NULL,
    "timezone" VARCHAR(64) NOT NULL,
    "educationSystemId" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "countries_code_upper" CHECK ("code" = UPPER("code") AND LENGTH("code") = 2)
);
CREATE TABLE IF NOT EXISTS "education_levels" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "stage" VARCHAR(40) NOT NULL,
    "educationSystemId" UUID NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "education_levels_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "education_level_subjects" (
    "educationLevelId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,

    CONSTRAINT "education_level_subjects_pkey" PRIMARY KEY ("educationLevelId", "subjectId")
);
CREATE TABLE IF NOT EXISTS "learning_goals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_goals_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "tutor_requests"
    ADD COLUMN IF NOT EXISTS "countryCode" CHAR(2),
    ADD COLUMN IF NOT EXISTS "timezone" VARCHAR(64),
    ADD COLUMN IF NOT EXISTS "educationLevelCode" VARCHAR(40),
    ADD COLUMN IF NOT EXISTS "subjectOther" VARCHAR(200),
    ADD COLUMN IF NOT EXISTS "learningGoal" VARCHAR(60),
    ADD COLUMN IF NOT EXISTS "learningGoalOther" VARCHAR(200),
    ADD COLUMN IF NOT EXISTS "preferredDayNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS "preferredTimeRanges" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS "budgetAmount" DECIMAL(12,2),
    ADD COLUMN IF NOT EXISTS "budgetCurrency" CHAR(3),
    ADD COLUMN IF NOT EXISTS "market" CHAR(3);

CREATE TABLE IF NOT EXISTS "tutor_request_subjects" (
    "tutorRequestId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,

    CONSTRAINT "tutor_request_subjects_pkey" PRIMARY KEY ("tutorRequestId", "subjectId")
);
CREATE UNIQUE INDEX IF NOT EXISTS "education_systems_code_key" ON "education_systems"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "countries_code_key" ON "countries"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "education_levels_code_key" ON "education_levels"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "learning_goals_code_key" ON "learning_goals"("code");

CREATE INDEX IF NOT EXISTS "currencies_sortOrder_idx" ON "currencies"("sortOrder");
CREATE INDEX IF NOT EXISTS "countries_sortOrder_idx" ON "countries"("sortOrder");
CREATE INDEX IF NOT EXISTS "education_levels_educationSystemId_sortOrder_idx" ON "education_levels"("educationSystemId", "sortOrder");
CREATE INDEX IF NOT EXISTS "education_level_subjects_subjectId_idx" ON "education_level_subjects"("subjectId");
CREATE INDEX IF NOT EXISTS "learning_goals_sortOrder_idx" ON "learning_goals"("sortOrder");
CREATE INDEX IF NOT EXISTS "tutor_requests_countryCode_idx" ON "tutor_requests"("countryCode");
CREATE INDEX IF NOT EXISTS "tutor_request_subjects_subjectId_idx" ON "tutor_request_subjects"("subjectId");
CREATE INDEX IF NOT EXISTS "tutor_requests_market_idx" ON "tutor_requests"("market");

CREATE TABLE IF NOT EXISTS "markets" (
    "code" CHAR(3) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "currencyName" VARCHAR(60) NOT NULL,
    "symbol" VARCHAR(8) NOT NULL,
    "decimals" INTEGER NOT NULL DEFAULT 2,
    "priceFormat" VARCHAR(10) NOT NULL DEFAULT 'symbol',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "markets_pkey" PRIMARY KEY ("code"),
    CONSTRAINT "markets_code_upper" CHECK ("code" = UPPER("code")),
    CONSTRAINT "markets_decimals_range" CHECK ("decimals" BETWEEN 0 AND 4)
);
CREATE TABLE IF NOT EXISTS "tutor_profile_rates" (
    "tutorProfileId" UUID NOT NULL,
    "marketCode" CHAR(3) NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tutor_profile_rates_pkey" PRIMARY KEY ("tutorProfileId", "marketCode"),
    CONSTRAINT "tutor_profile_rates_amount_positive" CHECK ("amount" > 0)
);

CREATE INDEX IF NOT EXISTS "tutor_profile_rates_marketCode_amount_idx" ON "tutor_profile_rates"("marketCode", "amount");

-- The two markets, and the currencies they refer to. They are needed before the
-- rest of the reference data is loaded (`npm run db:seed:base`).
INSERT INTO "currencies" ("code", "name", "symbol", "decimals", "sortOrder", "updatedAt") VALUES
    ('ETB', 'Ethiopian Birr', 'Br', 2, 0, CURRENT_TIMESTAMP),
    ('USD', 'US Dollar', '$', 2, 1, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
INSERT INTO "markets" ("code", "name", "currencyName", "symbol", "decimals", "priceFormat", "isDefault", "active", "sortOrder", "updatedAt") VALUES
    ('ETB', 'Ethiopia', 'Ethiopian Birr', 'Br', 2, 'code', true, true, 0, CURRENT_TIMESTAMP),
    ('USD', 'International', 'US Dollar', '$', 2, 'symbol', false, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutor_requests_budget_amount_with_currency') THEN
        ALTER TABLE "tutor_requests" ADD CONSTRAINT "tutor_requests_budget_amount_with_currency"
            CHECK ("budgetAmount" IS NULL OR "budgetCurrency" IS NOT NULL);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutor_requests_budget_currency_upper') THEN
        ALTER TABLE "tutor_requests" ADD CONSTRAINT "tutor_requests_budget_currency_upper"
            CHECK ("budgetCurrency" IS NULL OR "budgetCurrency" = UPPER("budgetCurrency"));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'countries_currencyCode_fkey') THEN
        ALTER TABLE "countries" ADD CONSTRAINT "countries_currencyCode_fkey"
            FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'countries_educationSystemId_fkey') THEN
        ALTER TABLE "countries" ADD CONSTRAINT "countries_educationSystemId_fkey"
            FOREIGN KEY ("educationSystemId") REFERENCES "education_systems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'education_levels_educationSystemId_fkey') THEN
        ALTER TABLE "education_levels" ADD CONSTRAINT "education_levels_educationSystemId_fkey"
            FOREIGN KEY ("educationSystemId") REFERENCES "education_systems"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'education_level_subjects_educationLevelId_fkey') THEN
        ALTER TABLE "education_level_subjects" ADD CONSTRAINT "education_level_subjects_educationLevelId_fkey"
            FOREIGN KEY ("educationLevelId") REFERENCES "education_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'education_level_subjects_subjectId_fkey') THEN
        ALTER TABLE "education_level_subjects" ADD CONSTRAINT "education_level_subjects_subjectId_fkey"
            FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutor_request_subjects_tutorRequestId_fkey') THEN
        ALTER TABLE "tutor_request_subjects" ADD CONSTRAINT "tutor_request_subjects_tutorRequestId_fkey"
            FOREIGN KEY ("tutorRequestId") REFERENCES "tutor_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutor_request_subjects_subjectId_fkey') THEN
        ALTER TABLE "tutor_request_subjects" ADD CONSTRAINT "tutor_request_subjects_subjectId_fkey"
            FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutor_profile_rates_tutorProfileId_fkey') THEN
        ALTER TABLE "tutor_profile_rates" ADD CONSTRAINT "tutor_profile_rates_tutorProfileId_fkey"
            FOREIGN KEY ("tutorProfileId") REFERENCES "tutor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'markets_rate_marketCode_fkey') THEN
        ALTER TABLE "markets" ADD CONSTRAINT "markets_rate_marketCode_fkey"
            FOREIGN KEY ("code") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- Requests made before this: Ethiopia buys in birr, everywhere else in dollars,
-- the same rule the application applies. No country means no market was recorded.
UPDATE "tutor_requests"
SET "market" = CASE WHEN "countryCode" = 'ET' THEN 'ETB' ELSE 'USD' END
WHERE "market" IS NULL AND "countryCode" IS NOT NULL;

-- A tutor's single price becomes their price in the market of its currency.
INSERT INTO "tutor_profile_rates" ("tutorProfileId", "marketCode", "amount", "updatedAt")
SELECT "id", "currency", "hourlyRate", CURRENT_TIMESTAMP
FROM "tutor_profiles"
WHERE "hourlyRate" > 0 AND "currency" IN ('ETB', 'USD')
ON CONFLICT DO NOTHING;

-- Any other price cannot be shown to anyone, so it is kept where the team will
-- see it rather than being dropped with the column.
UPDATE "tutor_profiles"
SET "adminNotes" = left(concat_ws(E'\n', nullif("adminNotes", ''),
    'Earlier hourly price: ' || "hourlyRate" || ' ' || coalesce("currency", '(currency not recorded)')
    || '. Ask the tutor for a price in ETB or USD.'), 4000)
WHERE "hourlyRate" > 0 AND ("currency" IS NULL OR "currency" NOT IN ('ETB', 'USD'));

DROP INDEX IF EXISTS "tutor_profiles_profileStatus_currency_hourlyRate_idx";
ALTER TABLE "tutor_profiles"
    DROP COLUMN "hourlyRate",
    DROP COLUMN "currency";
