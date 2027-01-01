import pg from 'pg'

// Whole numbers in the database are small enough to be plain numbers here.
pg.types.setTypeParser(20, Number)
let pool
export const db = () => (pool ||= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4, idleTimeoutMillis: 10000 }))
export const rows = async (sql, values) => (await db().query(sql, values)).rows
export async function transaction(work) {
  const client = await db().connect()
  try {
    await client.query('begin')
    const result = await work(async (sql, values) => (await client.query(sql, values)).rows)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

// Money is in whole rupees. A size missing from a product's stock isn't counted, so it never sells out.
export const SCHEMA = `
create table if not exists products (id text primary key, name text not null, type text not null, about text not null default '', price int not null check (price > 0),
  shape text not null default '', prints jsonb not null default '[]', sizes jsonb not null default '[]', photos jsonb not null default '[]', stock jsonb not null default '{}',
  rail text not null default '', active boolean not null default true, sort int not null default 0);
create table if not exists images (id text primary key, mime text not null, data bytea not null, private boolean not null default false, created timestamptz not null default now());
create sequence if not exists order_number start 1001;
create table if not exists orders (number int primary key default nextval('order_number'), token text unique not null, ref text unique not null, status text not null, payment text not null,
  paid boolean not null default false, items jsonb not null, subtotal int not null, discount int not null, code text not null default '', shipping int not null, total int not null, customer jsonb not null,
  courier text not null default '', tracking text not null default '', note text not null default '', txnid text unique, payu_id text, created timestamptz not null default now());
create index if not exists orders_created on orders (created desc);
create table if not exists discounts (code text primary key, kind text not null, value int not null check (value > 0), minimum int not null default 0, max_uses int, used int not null default 0, ends date, active boolean not null default true);
create table if not exists messages (id serial primary key, kind text not null, name text not null, email text not null, body jsonb not null, image text, done boolean not null default false, created timestamptz not null default now());
create table if not exists settings (id int primary key check (id = 1), value jsonb not null);
create table if not exists admin (id int primary key check (id = 1), password text, setup text, setup_ends timestamptz);
create table if not exists sessions (token text primary key, ends timestamptz not null);
create table if not exists hits (key text primary key, n int not null, ends timestamptz not null);
`
