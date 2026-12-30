-- needed by the trigram index on roadmaps.title
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- DropIndex
DROP INDEX "images_uploaded_by_idx";

-- DropIndex
DROP INDEX "resources_topic_id_idx";

-- DropIndex
DROP INDEX "roadmaps_creator_id_idx";

-- DropIndex
DROP INDEX "roadmaps_visibility_idx";

-- CreateIndex
CREATE INDEX "images_uploaded_by_created_at_idx" ON "images"("uploaded_by", "created_at" DESC);

-- CreateIndex
CREATE INDEX "resources_topic_id_position_idx" ON "resources"("topic_id", "position");

-- CreateIndex
CREATE INDEX "roadmaps_visibility_published_at_id_idx" ON "roadmaps"("visibility", "published_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "roadmaps_creator_id_updated_at_idx" ON "roadmaps"("creator_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "roadmaps_title_idx" ON "roadmaps" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "saved_roadmaps_user_id_saved_at_idx" ON "saved_roadmaps"("user_id", "saved_at" DESC);
