import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const learners = sqliteTable('learners', {
  id: text('id').primaryKey().notNull(),
  displayName: text('display_name').notNull(),
  email: text('email').notNull(),
  emailVerified: integer('email_verified').notNull().default(1),
  firstSeenAt: text('first_seen_at').notNull(),
  lastSeenAt: text('last_seen_at').notNull(),
  videoEnded: integer('video_ended').notNull().default(0),
});

export const visits = sqliteTable('lesson_visits', {
  learnerId: text('learner_id').notNull().references(() => learners.id),
  section: text('section').notNull(),
}, table => [primaryKey({ columns: [table.learnerId, table.section] })]);

export const assessments = sqliteTable('kmeans_assessments', {
  learnerId: text('learner_id').notNull(),
  mode: text('mode', { enum: ['pre', 'post'] }).notNull(),
  score: integer('score').notNull(),
  submittedAt: text('submitted_at').notNull(),
  choices: text('choices'),
}, table => [primaryKey({ columns: [table.learnerId, table.mode] })]);

export const agglomerativeAssessments = sqliteTable('agglomerative_assessments', {
  learnerId: text('learner_id').notNull(),
  mode: text('mode', { enum: ['pre', 'post'] }).notNull(),
  score: integer('score').notNull(),
  submittedAt: text('submitted_at').notNull(),
  choices: text('choices'),
}, table => [primaryKey({ columns: [table.learnerId, table.mode] })]);

export const clusteringAssessments = sqliteTable('clustering_assessments', {
  learnerId: text('learner_id').notNull(),
  mode: text('mode', { enum: ['pre', 'post'] }).notNull(),
  score: integer('score').notNull(),
  submittedAt: text('submitted_at').notNull(),
  choices: text('choices'),
}, table => [primaryKey({ columns: [table.learnerId, table.mode] })]);

export const videoSeconds = sqliteTable('video_seconds', {
  learnerId: text('learner_id').notNull().references(() => learners.id),
  second: integer('second').notNull(),
}, table => [primaryKey({ columns: [table.learnerId, table.second] })]);

export const answers = sqliteTable('video_answers', {
  learnerId: text('learner_id').notNull().references(() => learners.id),
  question: integer('question').notNull(),
  choice: integer('choice').notNull(),
  correct: integer('correct').notNull(),
}, table => [primaryKey({ columns: [table.learnerId, table.question] })]);

export const emailSignInLinks = sqliteTable('email_sign_in_links', {
  tokenHash: text('token_hash').primaryKey().notNull(),
  email: text('email').notNull(),
  networkHash: text('network_hash').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
  usedAt: integer('used_at'),
}, table => [
  index('email_sign_in_created').on(table.createdAt),
  index('email_sign_in_address').on(table.email, table.createdAt),
  index('email_sign_in_network').on(table.networkHash, table.createdAt),
]);

export const emailSessions = sqliteTable('email_sessions', {
  tokenHash: text('token_hash').primaryKey().notNull(),
  email: text('email').notNull(),
  expiresAt: integer('expires_at').notNull(),
  passwordAccount: text('password_account'),
  googleSubject: text('google_subject'),
  googleName: text('google_name'),
  googleEmailVerified: integer('google_email_verified'),
}, table => [index('email_session_expires').on(table.expiresAt)]);

export const passwordAccounts = sqliteTable('password_accounts', {
  email: text('email').primaryKey().notNull(),
  userId: text('user_id').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  salt: text('salt').notNull(),
  emailVerified: integer('email_verified').notNull().default(0),
});

export const passwordAttempts = sqliteTable('password_attempts', {
  id: integer('id').primaryKey(),
  address: text('address_hash').notNull(),
  network: text('network_hash').notNull(),
  attemptedAt: integer('attempted_at').notNull(),
}, table => [
  index('password_attempt_address').on(table.address, table.attemptedAt),
  index('password_attempt_network').on(table.network, table.attemptedAt),
  index('password_attempt_time').on(table.attemptedAt),
]);

export const unitPretests = sqliteTable('unit_pretests', {
  learner: text('learner_id').notNull(),
  unit: text('unit').notNull(),
  score: integer('score').notNull(),
  submittedAt: text('submitted_at').notNull(),
}, t => [primaryKey({ columns: [t.learner, t.unit] })]);
