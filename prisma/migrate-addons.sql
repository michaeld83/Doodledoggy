-- Idempotent ALTER script for existing Turso / SQLite DBs.
-- Safe to re-run: each statement catches "duplicate column" at the migrate API layer.

-- Litter
ALTER TABLE "Litter" ADD COLUMN "breedType" TEXT;

-- Reservation: customer + paid + fee add-ons
ALTER TABLE "Reservation" ADD COLUMN "customerId" TEXT;
ALTER TABLE "Reservation" ADD COLUMN "paid" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Reservation" ADD COLUMN "snugglePuppy" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Reservation" ADD COLUMN "snugglePuppyAmount" REAL;
ALTER TABLE "Reservation" ADD COLUMN "travelBag" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Reservation" ADD COLUMN "travelBagAmount" REAL;
ALTER TABLE "Reservation" ADD COLUMN "travelArrangements" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Reservation" ADD COLUMN "travelArrangementsNotes" TEXT;
ALTER TABLE "Reservation" ADD COLUMN "travelArrangementsAmount" REAL;
ALTER TABLE "Reservation" ADD COLUMN "customFeesJson" TEXT;
ALTER TABLE "Reservation" ADD COLUMN "feesTotal" REAL;

-- Customer table (create if missing handled in migrate route)
CREATE TABLE IF NOT EXISTS "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "Contract" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "reservationId" TEXT,
    "litterId" TEXT,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "depositAmount" REAL NOT NULL DEFAULT 0,
    "feesJson" TEXT,
    "totalAmount" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "docusignEnvelopeId" TEXT,
    "docusignStatus" TEXT,
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Contract_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Dog_breed_idx" ON "Dog"("breed");
CREATE INDEX IF NOT EXISTS "Customer_name_idx" ON "Customer"("name");
CREATE INDEX IF NOT EXISTS "Customer_email_idx" ON "Customer"("email");
CREATE INDEX IF NOT EXISTS "Customer_phone_idx" ON "Customer"("phone");
CREATE INDEX IF NOT EXISTS "Reservation_customerId_idx" ON "Reservation"("customerId");
CREATE INDEX IF NOT EXISTS "Reservation_status_idx" ON "Reservation"("status");
CREATE INDEX IF NOT EXISTS "Contract_customerId_idx" ON "Contract"("customerId");
CREATE INDEX IF NOT EXISTS "Contract_status_idx" ON "Contract"("status");

-- Puppy: call name, picker, snuggle / travel docs
ALTER TABLE "Puppy" ADD COLUMN "callName" TEXT;
ALTER TABLE "Puppy" ADD COLUMN "customerId" TEXT;
ALTER TABLE "Puppy" ADD COLUMN "wantsSnugglePuppy" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Puppy" ADD COLUMN "wantsTravelDocuments" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "Puppy_customerId_idx" ON "Puppy"("customerId");
CREATE INDEX IF NOT EXISTS "Puppy_litterId_idx" ON "Puppy"("litterId");

-- Best-effort backfill: picker + flags from linked reservation
UPDATE "Puppy"
SET "customerId" = (
  SELECT "customerId" FROM "Reservation"
  WHERE "Reservation"."puppyId" = "Puppy"."id" AND "Reservation"."customerId" IS NOT NULL
  LIMIT 1
)
WHERE "customerId" IS NULL
  AND EXISTS (
    SELECT 1 FROM "Reservation"
    WHERE "Reservation"."puppyId" = "Puppy"."id" AND "Reservation"."customerId" IS NOT NULL
  );

UPDATE "Puppy"
SET "wantsSnugglePuppy" = 1
WHERE EXISTS (
  SELECT 1 FROM "Reservation"
  WHERE "Reservation"."puppyId" = "Puppy"."id" AND "Reservation"."snugglePuppy" = 1
);

UPDATE "Puppy"
SET "wantsTravelDocuments" = 1
WHERE EXISTS (
  SELECT 1 FROM "Reservation"
  WHERE "Reservation"."puppyId" = "Puppy"."id"
    AND ("Reservation"."travelBag" = 1 OR "Reservation"."travelArrangements" = 1)
);

-- Customer preferred DocuSign template + Contract field audit
ALTER TABLE "Customer" ADD COLUMN "docusignTemplateKey" TEXT;
ALTER TABLE "Contract" ADD COLUMN "docusignTemplateKey" TEXT;
ALTER TABLE "Contract" ADD COLUMN "docusignTemplateId" TEXT;
ALTER TABLE "Contract" ADD COLUMN "templateFieldsJson" TEXT;

-- Payment: record payments against customers (pay over time)
CREATE TABLE IF NOT EXISTS "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "contractId" TEXT,
    "reservationId" TEXT,
    "amount" REAL NOT NULL,
    "method" TEXT,
    "paidWhere" TEXT,
    "paidAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Payment_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Payment_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Payment_customerId_idx" ON "Payment"("customerId");
CREATE INDEX IF NOT EXISTS "Payment_contractId_idx" ON "Payment"("contractId");

-- PotentialClient: standalone lead/interest records (no link to Customer/Reservation/Payment/Contract, no deposits)
CREATE TABLE IF NOT EXISTS "PotentialClient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "maxBudget" REAL,
    "openToDiscounted" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "wantsGoldendoodle" BOOLEAN NOT NULL DEFAULT false,
    "wantsBernedoodle" BOOLEAN NOT NULL DEFAULT false,
    "wantsMunchkinBernedoodle" BOOLEAN NOT NULL DEFAULT false,
    "openToAnyBreed" BOOLEAN NOT NULL DEFAULT false,
    "eyesBlue" BOOLEAN NOT NULL DEFAULT false,
    "eyesBrown" BOOLEAN NOT NULL DEFAULT false,
    "eyesGreen" BOOLEAN NOT NULL DEFAULT false,
    "eyesStandard" BOOLEAN NOT NULL DEFAULT false,
    "sexMale" BOOLEAN NOT NULL DEFAULT false,
    "sexFemale" BOOLEAN NOT NULL DEFAULT false,
    "sexEither" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE INDEX IF NOT EXISTS "PotentialClient_name_idx" ON "PotentialClient"("name");
CREATE INDEX IF NOT EXISTS "PotentialClient_status_idx" ON "PotentialClient"("status");
CREATE INDEX IF NOT EXISTS "PotentialClient_email_idx" ON "PotentialClient"("email");
CREATE INDEX IF NOT EXISTS "PotentialClient_phone_idx" ON "PotentialClient"("phone");
