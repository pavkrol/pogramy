-- CreateEnum
CREATE TYPE "DemoEventKind" AS ENUM ('SIGN_IN', 'MUTATION');

-- CreateTable
CREATE TABLE "demo_events" (
    "id" UUID NOT NULL,
    "visit_id" UUID NOT NULL,
    "kind" "DemoEventKind" NOT NULL,
    "operation" TEXT,
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demo_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "demo_events_visit_id_created_at_idx" ON "demo_events"("visit_id", "created_at");

-- CreateIndex
CREATE INDEX "demo_events_created_at_idx" ON "demo_events"("created_at");

-- Hand-written: only a mutation has an operation (D-112).
ALTER TABLE "demo_events" ADD CONSTRAINT "demo_events_operation_check" CHECK (("kind" = 'MUTATION') = ("operation" IS NOT NULL));
