CREATE TABLE "EconomyAccount" (
 "id" TEXT NOT NULL,"guildId" TEXT NOT NULL,"userId" TEXT NOT NULL,
 "balance" INTEGER NOT NULL DEFAULT 0,"lastDaily" TIMESTAMP(3),"lastWork" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "EconomyAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EconomyAccount_guildId_userId_key" ON "EconomyAccount"("guildId","userId");
CREATE INDEX "EconomyAccount_guildId_balance_idx" ON "EconomyAccount"("guildId","balance");
ALTER TABLE "EconomyAccount" ADD CONSTRAINT "EconomyAccount_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "EconomyTransaction" (
 "id" TEXT NOT NULL,"accountId" TEXT NOT NULL,"guildId" TEXT NOT NULL,"userId" TEXT NOT NULL,
 "type" TEXT NOT NULL,"amount" INTEGER NOT NULL,"balanceAfter" INTEGER NOT NULL,"counterpartyId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "EconomyTransaction_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EconomyTransaction_guildId_createdAt_idx" ON "EconomyTransaction"("guildId","createdAt");
CREATE INDEX "EconomyTransaction_accountId_createdAt_idx" ON "EconomyTransaction"("accountId","createdAt");
ALTER TABLE "EconomyTransaction" ADD CONSTRAINT "EconomyTransaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "EconomyAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "InventoryItem" (
 "id" TEXT NOT NULL,"accountId" TEXT NOT NULL,"itemKey" TEXT NOT NULL,"quantity" INTEGER NOT NULL DEFAULT 1,
 "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "InventoryItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "InventoryItem_accountId_itemKey_key" ON "InventoryItem"("accountId","itemKey");
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "EconomyAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
