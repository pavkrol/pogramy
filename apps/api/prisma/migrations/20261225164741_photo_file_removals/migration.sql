-- CreateTable
CREATE TABLE "photo_file_removals" (
    "key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_file_removals_pkey" PRIMARY KEY ("key")
);
