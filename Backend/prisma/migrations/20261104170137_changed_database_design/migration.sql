/*
  Warnings:

  - You are about to drop the column `code_url` on the `Submissions` table. All the data in the column will be lost.
  - You are about to drop the column `language` on the `Submissions` table. All the data in the column will be lost.
  - You are about to drop the column `problem_id` on the `Submissions` table. All the data in the column will be lost.
  - You are about to drop the column `problem_id` on the `challenge_questions` table. All the data in the column will be lost.
  - You are about to drop the column `problem_id` on the `problem_topics` table. All the data in the column will be lost.
  - You are about to drop the column `input_data` on the `test_cases` table. All the data in the column will be lost.
  - You are about to drop the column `problem_id` on the `test_cases` table. All the data in the column will be lost.
  - You are about to drop the `Problems` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `problems_code_langauges` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `question_id` to the `Submissions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `submitted_query` to the `Submissions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Submissions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `full_name` to the `User` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `User` table without a default value. This is not possible if the table is not empty.
  - Added the required column `question_id` to the `challenge_questions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `question_id` to the `problem_topics` table without a default value. This is not possible if the table is not empty.
  - Added the required column `question_id` to the `test_cases` table without a default value. This is not possible if the table is not empty.
  - Added the required column `test_database_id` to the `test_cases` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Submissions_problem_id_idx";

-- AlterTable
ALTER TABLE "Submissions" DROP COLUMN "code_url",
DROP COLUMN "language",
DROP COLUMN "problem_id",
ADD COLUMN     "error_message" TEXT,
ADD COLUMN     "output" TEXT,
ADD COLUMN     "question_id" INTEGER NOT NULL,
ADD COLUMN     "submitted_query" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "full_name" TEXT NOT NULL,
ADD COLUMN     "profile_image_url" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "challenge_questions" DROP COLUMN "problem_id",
ADD COLUMN     "question_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "problem_topics" DROP COLUMN "problem_id",
ADD COLUMN     "question_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "test_cases" DROP COLUMN "input_data",
DROP COLUMN "problem_id",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "is_hidden" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "question_id" INTEGER NOT NULL,
ADD COLUMN     "test_database_id" INTEGER NOT NULL;

-- DropTable
DROP TABLE "Problems";

-- DropTable
DROP TABLE "problems_code_langauges";

-- CreateTable
CREATE TABLE "Questions" (
    "id" SERIAL NOT NULL,
    "practice_database_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "explanation" TEXT NOT NULL,
    "hints" TEXT NOT NULL,
    "rating" INTEGER NOT NULL DEFAULT 0,
    "reference_query" TEXT NOT NULL,
    "evaluation_type" TEXT NOT NULL,
    "expected_columns" TEXT NOT NULL,
    "time_limit_ms" INTEGER NOT NULL,
    "memory_limit_ms" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Questions_slug_key" ON "Questions"("slug");

-- CreateIndex
CREATE INDEX "Submissions_question_id_idx" ON "Submissions"("question_id");
