// Create the billing tables in Neon. Safe to run again.
// Run: node tools/billing-init.mjs
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const envFile = join(root, ".env.billing.local");
if (!process.env.DATABASE_URL && existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
}
if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL. Add it to .env.billing.local or the environment.");
  process.exit(1);
}

const { neon } = await import("@neondatabase/serverless");
const sql = neon(process.env.DATABASE_URL);

const statements = [
  `CREATE TABLE IF NOT EXISTS billing_settings (
    id integer PRIMARY KEY,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS billing_counters (
    type text NOT NULL,
    year integer NOT NULL,
    seq integer NOT NULL DEFAULT 0,
    PRIMARY KEY (type, year)
  )`,
  `CREATE TABLE IF NOT EXISTS billing_documents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type text NOT NULL CHECK (type IN ('invoice', 'quotation')),
    number text NOT NULL UNIQUE,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text NOT NULL DEFAULT '',
    customer_address text NOT NULL DEFAULT '',
    issue_date date NOT NULL,
    due_date date NOT NULL,
    items jsonb NOT NULL,
    discount numeric(14,2) NOT NULL DEFAULT 0,
    gst_enabled boolean NOT NULL DEFAULT false,
    gst_mode text NOT NULL DEFAULT 'cgst_sgst',
    cgst_rate numeric(6,2) NOT NULL DEFAULT 0,
    sgst_rate numeric(6,2) NOT NULL DEFAULT 0,
    igst_rate numeric(6,2) NOT NULL DEFAULT 0,
    subtotal numeric(14,2) NOT NULL DEFAULT 0,
    tax numeric(14,2) NOT NULL DEFAULT 0,
    total numeric(14,2) NOT NULL DEFAULT 0,
    amount_paid numeric(14,2) NOT NULL DEFAULT 0,
    payment_status text NOT NULL DEFAULT 'unpaid',
    notes text NOT NULL DEFAULT '',
    terms text NOT NULL DEFAULT '',
    settings_snapshot jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS billing_documents_issue_date_idx ON billing_documents (issue_date DESC)`,
  `CREATE INDEX IF NOT EXISTS billing_documents_type_idx ON billing_documents (type)`
];

for (const statement of statements) {
  await sql.query(statement);
}
console.log("Billing tables are ready.");
