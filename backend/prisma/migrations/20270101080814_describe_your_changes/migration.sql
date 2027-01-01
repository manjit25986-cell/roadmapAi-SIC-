-- CreateEnum
CREATE TYPE "topic_level" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- AlterTable
ALTER TABLE "topics" ADD COLUMN     "level" "topic_level";
