import { index, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * Duplicate-card gifting: one single-use link per gifted spare card.
 * Only the SHA-256 digest of the gift token is stored; plaintext never touches the DB.
 */
export const cardGifts = pgTable(
  "card_gifts",
  {
    id: text("id").primaryKey(),
    giftTokenHash: text("gift_token_hash").notNull(),
    cardId: integer("card_id").notNull(),
    senderName: text("sender_name"),
    lang: text("lang").notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: text("created_at").notNull(),
    claimedAt: text("claimed_at"),
    claimedByHash: text("claimed_by_hash"),
    expiresAt: text("expires_at").notNull(),
  },
  (table) => [
    uniqueIndex("card_gifts_token_hash_uidx").on(table.giftTokenHash),
    index("card_gifts_status_idx").on(table.status),
  ]
);

export type CardGiftRow = typeof cardGifts.$inferSelect;
export type NewCardGiftRow = typeof cardGifts.$inferInsert;
