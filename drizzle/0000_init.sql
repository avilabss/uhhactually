CREATE TABLE "attempts" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"address" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "corrections" (
	"id" text PRIMARY KEY NOT NULL,
	"claim" text NOT NULL,
	"level" text NOT NULL,
	"expert" text NOT NULL,
	"correction" text NOT NULL,
	"art" text NOT NULL,
	"parent_id" text,
	"owner" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"hidden_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "nerds" (
	"correction_id" text NOT NULL,
	"visitor" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nerds_correction_id_visitor_pk" PRIMARY KEY("correction_id","visitor")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"correction_id" text NOT NULL,
	"reporter" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_correction_id_reporter_pk" PRIMARY KEY("correction_id","reporter")
);
--> statement-breakpoint
ALTER TABLE "corrections" ADD CONSTRAINT "corrections_parent_id_corrections_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."corrections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nerds" ADD CONSTRAINT "nerds_correction_id_corrections_id_fk" FOREIGN KEY ("correction_id") REFERENCES "public"."corrections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_correction_id_corrections_id_fk" FOREIGN KEY ("correction_id") REFERENCES "public"."corrections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_action_address" ON "attempts" USING btree ("action","address");--> statement-breakpoint
CREATE INDEX "corrections_wall" ON "corrections" USING btree ("published_at") WHERE "corrections"."published_at" is not null;