import { index, int, longtext, mysqlEnum, mysqlTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/** Starter authentication table; retained for compatibility with the web-db-user template. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Mock identities are intentionally limited to the three labeled demo accounts. */
export const workspaceMembers = mysqlTable("workspace_members", {
  id: varchar("id", { length: 40 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const documents = mysqlTable("documents", {
  id: varchar("id", { length: 40 }).primaryKey(),
  title: varchar("title", { length: 120 }).notNull(),
  content: longtext("content").notNull(),
  ownerId: varchar("owner_id", { length: 40 }).notNull().references(() => workspaceMembers.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => [index("documents_owner_idx").on(table.ownerId), index("documents_updated_idx").on(table.updatedAt)]);

export const documentShares = mysqlTable("document_shares", {
  documentId: varchar("document_id", { length: 40 }).notNull().references(() => documents.id, { onDelete: "cascade" }),
  memberId: varchar("member_id", { length: 40 }).notNull().references(() => workspaceMembers.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => [
  primaryKey({ columns: [table.documentId, table.memberId] }),
  index("document_shares_member_idx").on(table.memberId),
]);

export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type DocumentRecord = typeof documents.$inferSelect;
