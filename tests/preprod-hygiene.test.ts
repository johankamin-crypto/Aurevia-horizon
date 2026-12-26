import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Hygiène avant le premier push et le déploiement de préproduction :
 * variables d'environnement, .gitignore, absence de secrets, ordre des migrations.
 */

function walk(dir: string, skip = new Set(["node_modules", ".next", ".git"])): string[] {
  return readdirSync(dir).flatMap((n) => {
    if (skip.has(n)) return [];
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p, skip) : [p];
  });
}

const exampleVars = new Set(
  readFileSync(".env.example", "utf8")
    .split("\n")
    .map((l) => l.match(/^([A-Z][A-Z0-9_]*)=/)?.[1])
    .filter((v): v is string => Boolean(v)),
);

test(".env.example liste toutes les variables lues par le code", () => {
  const read = new Set<string>();
  for (const f of walk("src").filter((f) => /\.(ts|tsx)$/.test(f))) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) read.add(m[1]!);
    for (const m of src.matchAll(/(?:optionalServerEnv|requireServerEnv|intEnv)\(\s*"([A-Z][A-Z0-9_]*)"/g)) read.add(m[1]!);
    for (const m of src.matchAll(/providerVar: "([A-Z][A-Z0-9_]*)"/g)) read.add(m[1]!);
  }
  // Liste blanche des noms autorisés côté serveur
  const union = readFileSync("src/lib/env.server.ts", "utf8").match(/type ServerEnvName =([\s\S]*?);/)![1]!;
  for (const m of union.matchAll(/"([A-Z][A-Z0-9_]*)"/g)) read.add(m[1]!);
  read.delete("NODE_ENV"); // fourni par Next.js / Vercel
  assert.ok(read.size >= 25, `extraction trop faible (${read.size})`);
  for (const v of read) assert.ok(exampleVars.has(v), `${v} est lue par le code mais absente de .env.example`);
});

test(".env.example : aucune vraie clé, aucun secret public, secrets sensibles vides", () => {
  const example = readFileSync(".env.example", "utf8");
  assert.doesNotMatch(example, /sk_(live|test)_[A-Za-z0-9]{16,}|whsec_[A-Za-z0-9]{16,}|re_[A-Za-z0-9]{20,}|eyJhbGciOi[A-Za-z0-9_-]{30,}|sb_secret_/);
  for (const v of exampleVars) {
    if (v.startsWith("NEXT_PUBLIC_")) assert.doesNotMatch(v, /SERVICE_ROLE|SECRET|WEBHOOK|API_KEY|TOKEN/, v);
  }
  // Un gabarit recopié tel quel ne doit jamais ouvrir les crons ni signer des liens
  for (const v of ["CRON_SECRET", "EMAIL_UNSUBSCRIBE_SECRET", "EMAIL_WEBHOOK_SECRET", "SUPABASE_SERVICE_ROLE_KEY", "UPSTASH_REDIS_REST_TOKEN"]) {
    assert.match(example, new RegExp(`^${v}=\\s*$`, "m"), `${v} doit être vide dans le modèle`);
  }
});

test(".gitignore : environnement, clés, dumps, builds et archives ignorés ; modèle conservé", () => {
  const gi = readFileSync(".gitignore", "utf8").split("\n").map((l) => l.trim());
  for (const pattern of [".env*", "!.env.example", "node_modules/", ".next/", "*.pem", "*.key", "*.dump", "*.sql.gz", "*.zip", "*.log", "supabase/.temp/", ".vercel"]) {
    assert.ok(gi.includes(pattern), `motif manquant : ${pattern}`);
  }
  assert.ok(gi.indexOf("!.env.example") > gi.indexOf(".env*"), "!.env.example doit suivre .env*");
});

test("arborescence : aucun fichier sensible ni secret en dur avant le premier push", () => {
  const files = walk(".");
  const forbidden = files.filter((f) => /(^|\/)\.env(?!\.example$)|\.(pem|key|p12|pfx|dump|backup)$|\.sql\.gz$|(^|\/)id_(rsa|ed25519)/.test(f));
  assert.deepEqual(forbidden, []);
  const secret = /sk_(live|test)_[A-Za-z0-9]{16,}|rk_(live|test)_[A-Za-z0-9]{16,}|whsec_[A-Za-z0-9]{16,}|re_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_]{10,}|eyJhbGciOi[A-Za-z0-9_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}/;
  for (const f of files.filter((f) => /\.(ts|tsx|js|mjs|json|sql|md|ya?ml|sh|example)$/.test(f) && !f.endsWith("package-lock.json"))) {
    assert.doesNotMatch(readFileSync(f, "utf8"), secret, f);
  }
});

test("migrations : 21 fichiers, historiques et additifs, dans l'ordre attendu", () => {
  const migrations = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
  assert.deepEqual(migrations, [
    "20261222014458_brique1_init.sql",
    "20261222014546_brique2_catalog.sql",
    "20261222014609_brique3_learning.sql",
    "20261222014720_brique4_alerts.sql",
    "20261222014735_brique5_overlap.sql",
    "20261222014814_step6_paid_access.sql",
    "20261222014847_step7_i18n.sql",
    "20261223030605_reference_instruments.sql",
    "20261223033330_reference_eu_brvm_pea.sql",
    "20261223033948_reference_us_equities.sql",
    "20261224041932_learning_profile_agent.sql",
    "20261224044823_real_estate_projects.sql",
    "20261224050857_intensive_program.sql",
    "20261224203507_agent_quota_by_plan.sql",
    "20261225034210_garba_agent_quota_v3.sql",
    "20261225034600_garba_checkout_reservation.sql",
    "20261225035233_garba_stripe_observation_order.sql",
    "20261225224626_garba_withdrawal_requests.sql",
    "20261225225054_garba_internal_rpc_acl.sql",
    "20261226042000_garba_tracked_portfolios.sql",
    "20261226042001_garba_reference_identity.sql",
  ]);
  const seed = readFileSync("supabase/seed.sql", "utf8");
  assert.doesNotMatch(seed, /auth\.users/, "le seed ne crée aucun compte");
  assert.match(seed, /is_demo/);
});

test("promotion du premier admin : script sûr (refus si admin existant) et tracé dans le journal d'audit", () => {
  const sql = readFileSync("supabase/scripts/promote-first-admin.sql", "utf8");
  assert.match(sql, /if exists \(select 1 from public\.profiles where role = 'admin'\)/);
  assert.match(sql, /insert into public\.admin_audit_logs/);
  assert.match(sql, /'user\.role_bootstrap'/);
  assert.doesNotMatch(sql, /update public\.profiles set role = 'admin'\s*;/, "jamais de mise à jour sans cible");
});

test("vercel.json : déployable sur l'offre Hobby (aucune tâche planifiée plus fréquente qu'une fois par jour)", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons?: Array<{ path: string; schedule: string }> };
  for (const c of config.crons ?? []) {
    const [minute = "", hour = ""] = c.schedule.trim().split(/\s+/);
    assert.ok(/^\d+$/.test(minute) && /^\d+$/.test(hour), `${c.path} (${c.schedule}) tourne plus d'une fois par jour : refusé sur Hobby`);
  }
  // Les 5 tâches restent documentées pour le planificateur externe
  const doc = readFileSync("docs/planificateur-externe.md", "utf8");
  for (const job of ["alerts-dispatch", "alerts-plan", "stripe-reconcile", "market-sync", "cleanup"]) assert.match(doc, new RegExp(`/api/cron/${job}`));
});

test("migration 008 : référentiel en lecture seule pour les membres, ajout au journal réservé au payant", () => {
  const sql = readFileSync("supabase/migrations/20261223030605_reference_instruments.sql", "utf8");
  assert.match(sql, /alter table public\.reference_instruments enable row level security/);
  assert.match(sql, /create policy reference_instruments_read\s+on public\.reference_instruments for select/);
  assert.doesNotMatch(sql, /for (insert|update|delete|all)/i, "aucune politique d'écriture pour les membres");
  assert.match(sql, /not public\.has_paid_access\(\)/);
  assert.match(sql, /revoke all on function public\.reference_journal_asset\(text\) from public, anon/);
  // Jamais de recréation ni de modification des politiques existantes
  assert.doesNotMatch(sql, /drop policy|alter policy/i);
});

test("migration 009 : marquage PEA réservé aux admins et tracé, ajout au journal par identifiant", () => {
  const sql = readFileSync("supabase/migrations/20261223033330_reference_eu_brvm_pea.sql", "utf8");
  assert.match(sql, /function public\.admin_set_reference_pea\(p_id uuid, p_value boolean\)[\s\S]*if not public\.is_admin\(\)/);
  assert.match(sql, /log_admin_action\('reference\.pea_change'/);
  assert.match(sql, /check \(not pea_eligible or market = 'EU'\)/);
  assert.match(sql, /function public\.reference_journal_asset\(p_id uuid\)[\s\S]*not public\.has_paid_access\(\)/);
  assert.match(sql, /revoke all on function public\.reference_journal_asset\(uuid\) from public, anon/);
  // Les fiches rédigées ne sont jamais modifiées par le marquage PEA
  assert.match(sql, /update public\.assets set pea_eligible = p_value\s+where isin = v_ref\.isin and origin = 'reference'/);
  assert.doesNotMatch(sql, /drop policy|alter policy|create policy/i);
});

test("migration 011 : questionnaire sans données financières, agent sans écriture directe, quota en base", () => {
  const sql = readFileSync("supabase/migrations/20261224041932_learning_profile_agent.sql", "utf8");
  // Le questionnaire ne stocke ni revenus, ni patrimoine, ni goût du risque
  const tableDef = /create table public\.learning_profiles \(([\s\S]*?)\n\);/.exec(sql)?.[1] ?? "";
  assert.ok(tableDef.includes("knowledge") && tableDef.includes("situation"));
  assert.doesNotMatch(tableDef, /income|revenu|wealth|patrimoine|risk/i);
  assert.match(sql, /alter table public\.learning_profiles enable row level security/);
  assert.match(sql, /alter table public\.agent_messages enable row level security/);
  // Aucun droit d'écriture direct sur les messages pour les membres
  assert.match(sql, /revoke all on public\.agent_messages from anon, authenticated;\s*grant select, delete on public\.agent_messages to authenticated;/);
  // Quota quotidien et plafond global vérifiés en base, sous verrou
  assert.match(sql, /c_daily_limit\s+constant integer := 10/);
  assert.match(sql, /c_global_limit\s+constant integer := \d+/);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /AUREVIA_AGENT_QUOTA/);
  // Réponses et annulations réservées au serveur
  assert.match(sql, /grant execute on function public\.agent_reserve_message\(text\) to authenticated;/);
  assert.match(sql, /public\.agent_save_reply\(uuid, bigint, text, boolean\),\s*public\.agent_release_message\(uuid, bigint\),\s*public\.agent_purge_old\(\)\s*to service_role;/);
  // Effacement après 30 jours
  assert.match(sql, /interval '30 days'/);
  // Aucune table ni politique existante modifiée
  assert.doesNotMatch(sql, /alter table public\.(profiles|assets|investment_journal_entries)/);
  assert.doesNotMatch(sql, /drop policy|alter policy/i);
});

test("migration 012 : projets immobiliers en brouillon, publication par l'admin seulement, contrôle anti-injonction", () => {
  const sql = readFileSync("supabase/migrations/20261224044823_real_estate_projects.sql", "utf8");
  assert.match(sql, /alter table public\.real_estate_projects enable row level security/);
  assert.match(sql, /using \(status = 'published' or public\.is_admin\(\)\)/);
  assert.match(sql, /revoke all on public\.real_estate_projects from anon, authenticated;\s*grant select on public\.real_estate_projects to authenticated;/);
  assert.match(sql, /status\s+text not null default 'draft'/);
  assert.match(sql, /AUREVIA_PUBLISH_BLOCKED:prescriptive_language/);
  assert.match(sql, /AUREVIA_PUBLISH_BLOCKED:risks_json/);
  assert.match(sql, /if not public\.is_admin\(\) then/);
  assert.match(sql, /log_admin_action\('real_estate\.status'/);
  assert.match(sql, /log_admin_action\('real_estate\.update'/);
  assert.doesNotMatch(sql, /drop policy|alter policy/i);
});

test("migration 013 : formation intensive réservée aux abonnés, écriture par le serveur seulement", () => {
  const sql = readFileSync("supabase/migrations/20261224050857_intensive_program.sql", "utf8");
  assert.match(sql, /alter table public\.intensive_enrollments enable row level security/);
  assert.match(sql, /alter table public\.intensive_progress enable row level security/);
  assert.match(sql, /revoke all on public\.intensive_progress from anon, authenticated;/);
  assert.match(sql, /grant select on public\.intensive_progress to authenticated;/);
  assert.match(sql, /if not public\.profile_has_paid_access\(v_uid\) then/);
  assert.match(sql, /if not public\.profile_has_paid_access\(p_user_id\) then/);
  assert.match(sql, /p_lesson > public\.intensive_unlocked_count\(p_user_id\)/);
  assert.match(sql, /grant execute on function public\.record_intensive_attempt\(uuid, integer, integer, uuid\) to service_role;/);
  assert.match(sql, /revoke all on function public\.record_intensive_attempt\(uuid, integer, integer, uuid\) from public, anon, authenticated;/);
  assert.doesNotMatch(sql, /drop policy|alter policy|alter table public\.(profiles|learning_progress)/i);
});
