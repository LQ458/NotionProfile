create extension if not exists pgcrypto;

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_normalized text not null unique,
  status text not null check (status in ('pending', 'active', 'unsubscribed')),
  source text,
  consent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  token_hash text,
  token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists newsletter_preferences (
  subscriber_id uuid primary key references newsletter_subscribers(id) on delete cascade,
  topics text[] not null default '{}',
  content_types text[] not null default '{}',
  frequency text not null default 'weekly' check (frequency in ('weekly', 'monthly', 'immediate')),
  locale text,
  updated_at timestamptz not null default now()
);

create table if not exists newsletter_content_state (
  content_id text primary key,
  content_type text not null,
  notification_version integer not null default 0,
  content_hash text,
  last_seen_at timestamptz not null default now()
);

create table if not exists newsletter_content_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  content_id text not null,
  notification_version integer not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique (event_type, content_id, notification_version)
);

create table if not exists newsletter_delivery_log (
  id uuid primary key default gen_random_uuid(),
  delivery_key text not null unique,
  subscriber_id uuid not null references newsletter_subscribers(id) on delete cascade,
  content_id text not null,
  notification_version integer not null,
  channel text not null default 'email',
  status text not null,
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists newsletter_digest_issues (
  id uuid primary key default gen_random_uuid(),
  cadence text not null,
  locale text,
  status text not null default 'draft',
  content_event_ids uuid[] not null default '{}',
  scheduled_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists editorial_tasks (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  content_id text,
  reason text not null,
  evidence jsonb not null default '{}'::jsonb,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
