import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  linkedinId: text('linkedin_id').notNull().unique(),
  linkedinAccessToken: text('linkedin_access_token'),
  linkedinRefreshToken: text('linkedin_refresh_token'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const jobDescriptions = sqliteTable('job_descriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  title: text('title').notNull(),
  industry: text('industry').notNull(),
  companySize: text('company_size').notNull(),
  tone: text('tone').notNull(), // 'formal' | 'casual' | 'startup'
  rawInput: text('raw_input').notNull(), // JSON stringified JobInput
  generatedJD: text('generated_jd').notNull(), // JSON stringified GeneratedJD
  status: text('status').notNull().default('draft'), // 'draft' | 'posted'
  linkedinPostId: text('linkedin_post_id'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Inferred types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type JobDescription = typeof jobDescriptions.$inferSelect;
export type NewJobDescription = typeof jobDescriptions.$inferInsert;
