-- Схема БД. Полностью идемпотентна: можно выполнять при каждом старте.
-- Совместима с PostgreSQL 14+ и со встроенным PGlite (Postgres 19 WASM).

create table if not exists cities (
  id serial primary key,
  name text not null,
  slug text not null unique,
  prepositional text not null,
  region text,
  region_slug text,
  population int,
  is_active boolean not null default true,
  vacancies_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists professions (
  id serial primary key,
  name text not null,
  slug text not null unique,
  synonyms text[] not null default '{}',
  category text not null default 'other',
  is_popular boolean not null default false,
  vacancies_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists companies (
  id serial primary key,
  name text not null,
  slug text not null unique,
  inn text,
  description text,
  logo_url text,
  rating numeric(2,1),
  reviews_count int not null default 0,
  vacancies_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists vacancies (
  id bigserial primary key,
  source text not null default 'trudvsem',
  external_id text not null,
  provider_code text,
  title text not null,
  description text not null default '',
  city_id int references cities(id),
  profession_id int references professions(id),
  company_id int references companies(id),
  salary_from int,
  salary_to int,
  salary_period text not null default 'month',
  gross boolean not null default true,
  schedule text,
  experience text,
  employment text,
  is_remote boolean not null default false,
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active',
  url_original text,
  tags text[] not null default '{}',
  raw_json jsonb,
  content_hash text not null,
  search_tsv tsvector,
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);

create index if not exists v_city_status on vacancies (city_id, status, published_at desc);
create index if not exists v_prof_city_status on vacancies (profession_id, city_id, status);
create index if not exists v_hash on vacancies (content_hash);
create index if not exists v_search on vacancies using gin (search_tsv);
create index if not exists v_salary on vacancies (city_id, salary_to, salary_from);
create index if not exists v_company on vacancies (company_id);

create table if not exists offers (
  id serial primary key,
  provider_code text not null,
  external_id text not null,
  title text not null,
  profession_slug text,
  city_slug text,
  payout numeric(10,2) not null default 0,
  payout_type text not null default 'lead',
  landing_url text not null,
  is_active boolean not null default true,
  raw_json jsonb,
  created_at timestamptz not null default now(),
  unique (provider_code, external_id)
);

create table if not exists clicks (
  id text primary key,
  vacancy_id bigint references vacancies(id) on delete set null,
  offer_id int references offers(id) on delete set null,
  provider_code text,
  path text,
  ip_hash text,
  ua_hash text,
  referrer text,
  utm jsonb,
  created_at timestamptz not null default now()
);
create index if not exists clicks_created on clicks (created_at desc);

create table if not exists leads (
  id bigserial primary key,
  click_id text,
  provider_code text,
  vacancy_id bigint references vacancies(id) on delete set null,
  city_id int references cities(id) on delete set null,
  name text not null,
  phone_hash text not null,
  phone_enc text not null,
  ip_hash text,
  status text not null default 'new',
  payout numeric(10,2) not null default 0,
  postback_json jsonb,
  consent boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_phone on leads (phone_hash, created_at desc);
create index if not exists leads_click on leads (click_id);
create index if not exists leads_status on leads (status, created_at desc);

create table if not exists events (
  id bigserial primary key,
  type text not null,
  path text,
  vacancy_id bigint,
  provider_code text,
  utm jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_type_created on events (type, created_at desc);

create table if not exists employers (
  id serial primary key,
  company_name text not null,
  inn text,
  email text not null unique,
  phone text,
  password_hash text not null,
  balance numeric(10,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists employer_vacancies (
  id bigserial primary key,
  employer_id int not null references employers(id) on delete cascade,
  vacancy_id bigint not null references vacancies(id) on delete cascade,
  tariff text not null default 'base',
  paid_until timestamptz,
  status text not null default 'moderation',
  moderation_note text,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id bigserial primary key,
  employer_id int references employers(id) on delete set null,
  amount numeric(10,2) not null,
  tariff text,
  provider text not null default 'yookassa',
  external_id text unique,
  status text not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists salary_stats (
  city_id int not null references cities(id) on delete cascade,
  profession_id int not null references professions(id) on delete cascade,
  day date not null,
  median int, p25 int, p75 int, count int not null default 0,
  primary key (city_id, profession_id, day)
);

create table if not exists postings (
  id serial primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null,
  body text not null,
  published_at timestamptz not null default now(),
  is_published boolean not null default true
);

create table if not exists employer_requests (
  id bigserial primary key,
  company text,
  contact_name text not null,
  phone text not null,
  email text,
  city text,
  message text,
  ip_hash text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  actor text,
  action text not null,
  entity text,
  entity_id text,
  payload jsonb,
  created_at timestamptz not null default now()
);

-- Догоняющие миграции: безопасно выполняются на существующей базе.
alter table leads add column if not exists ip_hash text;
alter table employer_requests add column if not exists ip_hash text;
alter table vacancies add column if not exists tags text[] not null default '{}';
alter table cities add column if not exists vacancies_count int not null default 0;

-- Картинка вакансии, загруженная из админки
alter table vacancies add column if not exists image_url text;

alter table cities add column if not exists lat numeric;
alter table cities add column if not exists lon numeric;
