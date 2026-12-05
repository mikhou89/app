// SQLite storage via Node's built-in node:sqlite (no native build step).
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = process.env.DATA_DIR || path.resolve(import.meta.dirname, '../data');

export function openDb(file = process.env.DB_FILE || path.join(DATA_DIR, 'qoffa.db')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (
      key TEXT PRIMARY KEY,               -- retailer:externalId
      retailer TEXT NOT NULL,
      external_id TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      image TEXT,
      price REAL,                         -- TND as displayed; NULL = not retrievable
      old_price REAL,
      promo_label TEXT,
      size_value REAL,
      size_unit TEXT,
      unit_price REAL,
      by_weight INTEGER DEFAULT 0,
      url TEXT NOT NULL,
      category TEXT,
      available INTEGER DEFAULT 1,
      source TEXT NOT NULL,               -- strategy that produced it (graphql, jsonld, html, import…)
      verified_at TEXT NOT NULL,          -- ISO time the price was read from the retailer
      first_seen TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_products_retailer ON products(retailer);
    CREATE TABLE IF NOT EXISTS price_history (
      key TEXT NOT NULL, price REAL, verified_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS matches (
      ingredient_id TEXT NOT NULL,
      product_key TEXT NOT NULL REFERENCES products(key) ON DELETE CASCADE,
      score REAL NOT NULL,
      manual INTEGER DEFAULT 0,
      PRIMARY KEY (ingredient_id, product_key)
    );
    CREATE TABLE IF NOT EXISTS sync_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      retailer TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,               -- running | ok | partial | failed
      strategy TEXT,
      products INTEGER DEFAULT 0,
      message TEXT
    );
    CREATE TABLE IF NOT EXISTS connector_state (
      retailer TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_state (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      json TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  return db;
}

export const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

export function upsertProduct(db, p) {
  const now = new Date().toISOString();
  const prev = db.prepare('SELECT price FROM products WHERE key = ?').get(p.key);
  db.prepare(`
    INSERT INTO products (key, retailer, external_id, name, brand, image, price, old_price, promo_label, size_value, size_unit, unit_price, by_weight, url, category, available, source, verified_at, first_seen)
    VALUES (:key, :retailer, :external_id, :name, :brand, :image, :price, :old_price, :promo_label, :size_value, :size_unit, :unit_price, :by_weight, :url, :category, :available, :source, :verified_at, :now)
    ON CONFLICT(key) DO UPDATE SET name=excluded.name, brand=excluded.brand, image=excluded.image, price=excluded.price, old_price=excluded.old_price,
      promo_label=excluded.promo_label, size_value=excluded.size_value, size_unit=excluded.size_unit, unit_price=excluded.unit_price, by_weight=excluded.by_weight,
      url=excluded.url, category=COALESCE(excluded.category, products.category), available=excluded.available, source=excluded.source, verified_at=excluded.verified_at
  `).run({
    key: p.key, retailer: p.retailer, external_id: p.externalId, name: p.name, brand: p.brand ?? null, image: p.image ?? null,
    price: p.price ?? null, old_price: p.oldPrice ?? null, promo_label: p.promoLabel ?? null,
    size_value: p.size?.value ?? null, size_unit: p.size?.unit ?? null, unit_price: p.unitPrice ?? null, by_weight: p.byWeight ? 1 : 0,
    url: p.url, category: p.category ?? null, available: p.available === false ? 0 : 1, source: p.source, verified_at: p.verifiedAt, now,
  });
  if (!prev || prev.price !== (p.price ?? null)) db.prepare('INSERT INTO price_history (key, price, verified_at) VALUES (?, ?, ?)').run(p.key, p.price ?? null, p.verifiedAt);
}

export function rowToOffer(r) {
  return {
    key: r.key, retailer: r.retailer, name: r.name, brand: r.brand, image: r.image,
    price: r.price, size: r.size_value ? { value: r.size_value, unit: r.size_unit } : null, unitPrice: r.unit_price, byWeight: !!r.by_weight,
    promo: r.old_price && r.price != null && r.old_price > r.price ? { oldPrice: r.old_price, label: r.promo_label } : r.promo_label ? { label: r.promo_label } : null,
    url: r.url, category: r.category, available: !!r.available && r.price != null, verifiedAt: r.verified_at, source: r.source,
    matchScore: r.score ?? undefined,
  };
}
