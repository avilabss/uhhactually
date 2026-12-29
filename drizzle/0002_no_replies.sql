-- A reply quotes what it answers, which may have been link-only or taken down. Without the link to
-- it nothing would keep the reply private or take it down too. Ones the site came with are public.
DELETE FROM "corrections" WHERE "parent_id" IN (SELECT "id" FROM "corrections" WHERE "owner" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "corrections" DROP CONSTRAINT "corrections_parent_id_corrections_id_fk";
--> statement-breakpoint
ALTER TABLE "corrections" DROP COLUMN "level";--> statement-breakpoint
ALTER TABLE "corrections" DROP COLUMN "parent_id";