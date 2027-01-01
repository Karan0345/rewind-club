// Makes the tables, adds the sample products to an empty shop, and prints a
// one-time link for choosing the admin password. Safe to run again: that is
// also how to get back in after forgetting the password.
import crypto from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { db, rows, SCHEMA } from '../api/_db.js'
import { digest } from '../api/_admin.js'

await db().query(SCHEMA)
if (!(await rows('select 1 from products limit 1')).length && !(await rows('select 1 from settings')).length) {
  const samples = JSON.parse(await readFile(new URL('../samples.json', import.meta.url), 'utf8'))
  for (const [i, p] of samples.entries())
    await rows('insert into products (id, name, type, about, price, shape, prints, sizes, rail, sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [p.id, p.name, p.type, p.about, p.price, p.shape, JSON.stringify(p.prints), JSON.stringify(p.sizes), p.rail, i])
  await rows(`insert into settings (id, value) values (1, '{}')`)
  console.log(`Added ${samples.length} sample products.`)
}
const key = crypto.randomBytes(24).toString('base64url')
await rows(`insert into admin (id, setup, setup_ends) values (1, $1, now() + interval '2 days') on conflict (id) do update set setup = $1, setup_ends = now() + interval '2 days'`, [digest(key)])
console.log(`Choose your password within 2 days:\n${process.env.SITE || 'https://rewindclub.store'}/admin#setup=${key}`)
await db().end()
