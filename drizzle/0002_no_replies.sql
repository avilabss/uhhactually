ALTER TABLE "corrections" DROP CONSTRAINT "corrections_parent_id_corrections_id_fk";
--> statement-breakpoint
ALTER TABLE "corrections" DROP COLUMN "level";--> statement-breakpoint
ALTER TABLE "corrections" DROP COLUMN "parent_id";