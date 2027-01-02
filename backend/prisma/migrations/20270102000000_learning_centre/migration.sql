-- Learning centre: lesson progress, review queue, daily points, exam results.
-- Additive: four new tables, nothing existing is changed.

CREATE TABLE "lesson_progress" (
    "userId" UUID NOT NULL,
    "lessonSlug" VARCHAR(60) NOT NULL,
    "bestScore" INTEGER NOT NULL,
    "completions" INTEGER NOT NULL DEFAULT 1,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("userId", "lessonSlug"),
    CONSTRAINT "lesson_progress_bestScore_check" CHECK ("bestScore" BETWEEN 0 AND 100)
);

CREATE TABLE "review_items" (
    "userId" UUID NOT NULL,
    "questionId" VARCHAR(40) NOT NULL,
    "box" INTEGER NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "review_items_pkey" PRIMARY KEY ("userId", "questionId")
);
CREATE INDEX "review_items_userId_dueAt_idx" ON "review_items"("userId", "dueAt");

CREATE TABLE "learning_days" (
    "userId" UUID NOT NULL,
    "day" DATE NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "learning_days_pkey" PRIMARY KEY ("userId", "day")
);

CREATE TABLE "exam_attempts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "examSlug" VARCHAR(60) NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "seconds" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "exam_attempts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "exam_attempts_score_check" CHECK ("score" BETWEEN 0 AND "total")
);
CREATE INDEX "exam_attempts_userId_createdAt_idx" ON "exam_attempts"("userId", "createdAt");

ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "learning_days" ADD CONSTRAINT "learning_days_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
