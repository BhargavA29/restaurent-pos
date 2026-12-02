CREATE TABLE "inventory_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"stock_group" text DEFAULT 'other' NOT NULL,
	"unit" text NOT NULL,
	"quantity" numeric(10, 2) DEFAULT 0 NOT NULL,
	"step" numeric(10, 2) DEFAULT 1 NOT NULL,
	"low_at" numeric(10, 2) DEFAULT 0 NOT NULL,
	"full_at" numeric(10, 2) DEFAULT 10 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
