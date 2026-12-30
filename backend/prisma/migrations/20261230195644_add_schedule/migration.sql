-- AlterTable
ALTER TABLE "roadmaps" ADD COLUMN     "duration_weeks" INTEGER,
ADD COLUMN     "weekly_hours" INTEGER;

-- AlterTable
ALTER TABLE "topics" ADD COLUMN     "end_week" INTEGER,
ADD COLUMN     "estimated_hours" INTEGER,
ADD COLUMN     "start_week" INTEGER;
