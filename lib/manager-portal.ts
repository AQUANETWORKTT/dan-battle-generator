import "server-only";
import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { database } from "./creator-api-search/db";
import { GET as managerAssignments } from "@/app/api/data-analysis/manager-assignments/route";
import { recruitmentManagerIdentity } from "./recruitment-manager-aliases";
import {TEST_MANAGER_KEY,TEST_SOURCE_KEY} from './manager-test-preview';

const assignmentKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");
export const firstClassManagerGroup = (group: unknown) =>
  group === "Team Dan / James" || group === "Team Mike / Indi";
export async function managerAndJuniorKeys(manager: string) {
  const preview=manager===TEST_MANAGER_KEY;
  if(preview)manager=TEST_SOURCE_KEY;
  const r = await database()
    .from("poster_templates")
    .select("template_json")
    .eq("name", "manager-assignment-settings")
    .maybeSingle();
  check(r.error);
  const assignments = r.data?.template_json?.assignments || {},
    parents: Record<string, string> = assignments.managerParents || {},
    root = recruitmentManagerIdentity(manager),
    keys = new Set([root]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [child, parent] of Object.entries(parents))
      if (
        keys.has(recruitmentManagerIdentity(parent)) &&
        !keys.has(recruitmentManagerIdentity(child))
      ) {
        keys.add(recruitmentManagerIdentity(child));
        changed = true;
      }
  }
  return [...keys,...(preview?[TEST_MANAGER_KEY]:[])];
}
export async function managerRole(manager: string) {
  const root = recruitmentManagerIdentity(manager),
    r = await database()
      .from("poster_templates")
      .select("template_json")
      .eq("name", "manager-assignment-settings")
      .maybeSingle();
  check(r.error);
  const parents: Record<string, string> =
    r.data?.template_json?.assignments?.managerParents || {};
  if (/dan.*james|mike.*indi|indi.*mike/.test(root)) return "owner";
  if (
    Object.values(parents).some(
      (parent) => recruitmentManagerIdentity(parent) === root,
    )
  )
    return "executive";
  if (
    Object.keys(parents).some(
      (child) => recruitmentManagerIdentity(child) === root,
    )
  )
    return "junior";
  return "senior";
}
async function allowedManagerKeys() {
  const r = await database()
    .from("poster_templates")
    .select("template_json")
    .eq("name", "manager-assignment-settings")
    .maybeSingle();
  check(r.error);
  const a = r.data?.template_json?.assignments || {},
    deleted = new Set((a.deletedManagers || []).map(assignmentKey));
  return new Set<string>([TEST_MANAGER_KEY,...
    Object.entries(a.managerGroups || {})
      .filter(
        ([k, g]) => firstClassManagerGroup(g) && !deleted.has(assignmentKey(k)),
      )
      .map(([k]) => recruitmentManagerIdentity(k))],
  );
}

export const MANAGER_COOKIE = "first-class-manager-session";
const MASTER_MANAGER_PASSWORD = process.env.MANAGER_MASTER_PASSWORD || "dan44";
const accounts = "manager_portal_accounts",
  sessions = "manager_portal_sessions",
  deletedAccountsSetting = "manager-portal-deleted-accounts-v1",
  passwordDisplaysSetting = "manager-portal-password-displays-v1";
const credentialPlan = {
  ABBIE: ["ABBIE", "AGR01"],
  ALFIETALIA: ["ALFIETALIA", "AT02"],
  ALICE: ["ALICE", "AP03"],
  CAM: ["CAM", "CD04"],
  CHLOE: ["CHLOE", "CW05"],
  CJ: ["CJ", "CT06"],
  CRISPY: ["CRISPY", "CS07"],
  DANJAMES: ["DANJAMES", "DJ08"],
  DEMI: ["DEMI", "DW09"],
  FEARNE: ["FEARNE", "FG10"],
  KASH: ["KASH", "KS11"],
  KAYDENMADS: ["KAYDENMADS", "KM12"],
  KAYDENANDMADS: ["KAYDENMADS", "KM12"],
  KYRANASH: ["KYRANASH", "KA13"],
  LAUREN: ["LAUREN", "LA14"],
  LEO: ["LEO", "LM15"],
  LIV: ["LIV", "OT16"],
  LOUISE: ["LOUISE", "LO17"],
  LUCA: ["LUCA", "LI18"],
  MARCY: ["MARCY", "ME19"],
  MEGAN: ["MEGAN", "MG20"],
  MILLIE: ["MILLIE", "MA21"],
  PRIMAL: ["PRIMAL", "PR22"],
  RACH: ["RACH", "RC23"],
  TEZZA: ["TEZZA", "TT24"],
} as const;
const credentialKey = (name: string) =>
  name
    .replace(/^team\s+/i, "")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();
function plannedCredentials(name: string) {
  const planned =
    credentialPlan[credentialKey(name) as keyof typeof credentialPlan];
  return planned ? { username: planned[0], password: planned[1] } : null;
}
const managerDisplayName = (name: string) =>
  credentialKey(name) === "DANJAMES" ? "Dan James" : name;
export type ManagerAccount = {
  id: string;
  number: number;
  manager_key: string;
  display_name: string;
  username: string;
  password_hash: string | null;
  enabled: boolean;
  version: number;
  password_changed_at: string | null;
  updated_at: string;
};
function check(error: { message: string; code?: string } | null) {
  if (error)
    throw Error(
      /42P01|PGRST205/.test(error.code || "")
        ? "Manager accounts need database setup. Apply supabase/manager_portal.sql to the First Class submissions project."
        : error.message,
    );
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const passwordDisplayKey = () =>
  createHash("sha256")
    .update(
      process.env.MANAGER_PASSWORD_DISPLAY_KEY ||
        process.env.ADMIN_PASSWORD ||
        MASTER_MANAGER_PASSWORD,
    )
    .digest();
function encryptPasswordDisplay(password: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", passwordDisplayKey(), iv),
    encrypted = Buffer.concat([
      cipher.update(password, "utf8"),
      cipher.final(),
    ]),
    tag = cipher.getAuthTag();
  return [iv, tag, encrypted]
    .map((part) => part.toString("base64url"))
    .join(".");
}
function decryptPasswordDisplay(value: string | null) {
  if (!value) return "";
  try {
    const [iv, tag, encrypted] = value
      .split(".")
      .map((part) => Buffer.from(part, "base64url"));
    if (!iv || !tag || !encrypted) return "";
    const decipher = createDecipheriv("aes-256-gcm", passwordDisplayKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}
async function passwordDisplays() {
  const r = await database()
    .from("poster_templates")
    .select("template_json")
    .eq("name", passwordDisplaysSetting)
    .maybeSingle();
  check(r.error);
  return (r.data?.template_json?.displays || {}) as Record<string, string>;
}
async function savePasswordDisplay(accountId: string, value: string) {
  const displays = await passwordDisplays();
  displays[accountId] = encryptPasswordDisplay(value);
  const r = await database()
    .from("poster_templates")
    .upsert(
      { name: passwordDisplaysSetting, template_json: { displays } },
      { onConflict: "name" },
    );
  check(r.error);
}
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
export async function hashPassword(password: string) {
  if (password.length < 4 || password.length > 128)
    throw Error("Use a password between 4 and 128 characters.");
  const salt = randomBytes(16).toString("hex");
  return (
    salt + ":" + (await derive(password.toLowerCase(), salt)).toString("hex")
  );
}
export async function verifyPassword(password: string, hash: string | null) {
  const [salt, key] = (hash || "0".repeat(32) + ":" + "0".repeat(128)).split(
    ":",
  );
  let valid = false;
  for (const candidate of new Set([
    password.slice(0, 129).toLowerCase(),
    password.slice(0, 129),
    password.slice(0, 129).toUpperCase(),
  ])) {
    const actual = await derive(candidate, salt);
    if (
      hash &&
      key.length === 128 &&
      timingSafeEqual(actual, Buffer.from(key, "hex"))
    )
      valid = true;
  }
  return valid;
}

export function publicAccount(a: ManagerAccount) {
  return {
    id: a.id,
    managerKey: a.manager_key,
    name: managerDisplayName(a.display_name),
    username: a.username,
    enabled: a.enabled,
    passwordSet: Boolean(a.password_hash),
    passwordChangedAt: a.password_changed_at,
    version: a.version,
  };
}
async function deletedAccountKeys() {
  const r = await database()
    .from("poster_templates")
    .select("template_json")
    .eq("name", deletedAccountsSetting)
    .maybeSingle();
  check(r.error);
  return new Set<string>(
    ((r.data?.template_json?.managerKeys || []) as string[]).map(
      recruitmentManagerIdentity,
    ),
  );
}
async function saveDeletedAccountKeys(keys: Set<string>) {
  const r = await database()
    .from("poster_templates")
    .upsert(
      {
        name: deletedAccountsSetting,
        template_json: { managerKeys: [...keys].sort() },
      },
      { onConflict: "name" },
    );
  check(r.error);
}
export async function syncAccounts() {
  const db = database();
  const settings = await db
    .from("poster_templates")
    .select("template_json")
    .eq("name", "manager-assignment-settings")
    .maybeSingle();
  check(settings.error);
  const [saved, explicitlyDeleted] = await Promise.all([
    db.from(accounts).select("*").order("number"),
    deletedAccountKeys(),
  ]);
  check(saved.error);
  const assignment = settings.data?.template_json?.assignments || {},
    names: Record<string, string> = assignment.managerNames || {},
    groups: Record<string, string> = assignment.managerGroups || {};
  const norm = recruitmentManagerIdentity;
  const loginName = (name: string) =>
    name
      .replace(/^team\s+/i, "")
      .trim()
      .toUpperCase()
      .slice(0, 60);
  const deleted = new Set(
    (assignment.deletedManagers || []).map(assignmentKey),
  );
  const candidates = new Map<string, string>(),
    mikeIndiKeys = new Set<string>();
  const discovered = await managerAssignments();
  if (!discovered.ok)
    throw Error("Could not load manager assignments. Please retry.");
  if (discovered.ok) {
    const data = await discovered.json();
    for (const m of data.managers || [])
      if (
        firstClassManagerGroup(m.group) &&
        !deleted.has(assignmentKey(m.key))
      ) {
        const key = norm(m.key);
        if (!explicitlyDeleted.has(key)) candidates.set(key, m.name);
        if (m.group === "Team Mike / Indi") mikeIndiKeys.add(key);
      }
  }
  for (const raw of [
    ...new Set([...Object.keys(groups), ...Object.keys(names)]),
  ].sort()) {
    const key = norm(raw),
      group = groups[raw];
    if (
      deleted.has(assignmentKey(raw)) ||
      !firstClassManagerGroup(group) ||
      explicitlyDeleted.has(key)
    )
      continue;
    const label =
      names[raw] ||
      raw
        .split("@")[0]
        .replace(/^firstclassagency[_.-]?/i, "")
        .replace(/[_.-]/g, " ");
    candidates.set(key, label);
    if (group === "Team Mike / Indi") mikeIndiKeys.add(key);
  }
  if((saved.data||[]).some(a=>a.manager_key===TEST_MANAGER_KEY))candidates.set(TEST_MANAGER_KEY,'Test');
  for (const [key, name] of candidates) {
    const existing = (saved.data || []).find((a) => a.manager_key === key);
    if (!existing) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const r = await db.from(accounts).insert({
          manager_key: key,
          display_name: name,
          username:
            (plannedCredentials(name)?.username || loginName(name)) +
            (attempt ? " " + (attempt + 1) : ""),
        });
        if (!r.error) break;
        if (r.error.code !== "23505") check(r.error);
        const concurrent = await db
          .from(accounts)
          .select("id")
          .eq("manager_key", key)
          .maybeSingle();
        check(concurrent.error);
        if (concurrent.data) break;
        if (attempt === 19)
          throw Error(
            "Could not allocate a unique manager username. Please try again.",
          );
      }
    } else if (
      existing.display_name !== name ||
      (mikeIndiKeys.has(key) && !existing.enabled)
    ) {
      const r = await db
        .from(accounts)
        .update({
          display_name: name,
          username: loginName(name),
          ...(mikeIndiKeys.has(key) ? { enabled: true } : {}),
          version: existing.version + 1,
        })
        .eq("id", existing.id);
      check(r.error);
    }
  }
  for (const old of saved.data || [])
    if (old.manager_key!==TEST_MANAGER_KEY&&!candidates.has(old.manager_key) && old.enabled) {
      const r = await db
        .from(accounts)
        .update({ enabled: false, version: old.version + 1 })
        .eq("id", old.id);
      check(r.error);
    }
  const result = await db.from(accounts).select("*").order("number");
  check(result.error);
  const bTierKeys=new Set<string>((assignment.bTierManagers||[]).map(norm));
  return (result.data as ManagerAccount[])
    .filter((a) => candidates.has(a.manager_key))
    .map(a=>({...publicAccount(a),group:mikeIndiKeys.has(a.manager_key)?'Team Mike / Indi':'Team Dan / James',tier:bTierKeys.has(norm(a.manager_key))?'B' as const:'A' as const}));
}
export async function accountForSession(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [s, allowed] = await Promise.all([
    database()
      .from(sessions)
      .select("version,manager_portal_accounts(*)")
      .eq("token_hash", digest(token))
      .gt("expires_at", new Date().toISOString())
      .maybeSingle(),
    allowedManagerKeys(),
  ]);
  check(s.error);
  if (!s.data) return null;
  const joined = s.data.manager_portal_accounts as unknown as
      ManagerAccount | ManagerAccount[] | null,
    a = Array.isArray(joined) ? joined[0] : joined;
  return a &&
    a.enabled &&
    a.version === s.data.version &&
    allowed.has(a.manager_key)
    ? a
    : null;
}

export async function createSession(a: ManagerAccount) {
  const token = randomBytes(32).toString("hex");
  const r = await database()
    .from(sessions)
    .insert({
      token_hash: digest(token),
      account_id: a.id,
      version: a.version,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
  check(r.error);
  // Immutable login events share the existing private key/timestamp store.
  // audit: keys never enter the hashed rate-limit buckets and survive session deletion.
  const audit = await database()
    .from("manager_portal_limits")
    .insert({
      key: "audit:login:" + a.id + ":" + randomBytes(16).toString("hex"),
      started_at: new Date().toISOString(),
      attempts: 1,
    });
  if (audit.error) {
    await database().from(sessions).delete().eq("token_hash", digest(token));
    check(audit.error);
  }
  return token;
}
export async function endSession(token?: string) {
  if (token) {
    const r = await database()
      .from(sessions)
      .delete()
      .eq("token_hash", digest(token));
    check(r.error);
  }
}
export async function limitAttempt(key: string) {
  const r = await database().rpc("manager_portal_attempt", {
    bucket: digest(key),
  });
  check(r.error);
  if (!r.data) throw Error("Too many attempts. Try again in 15 minutes.");
}
export async function loginManager(
  username: string,
  password: string,
  ip: string,
) {
  await limitAttempt("ip:" + ip);
  await limitAttempt("name:" + username.toUpperCase());
  const r = await database()
    .from(accounts)
    .select("*")
    .eq("username", username.trim().toUpperCase())
    .maybeSingle();
  check(r.error);
  if (!r.data) throw Error("No manager account matches that username.");
  if (!r.data.enabled || !(await allowedManagerKeys()).has(r.data.manager_key))
    throw Error("This manager account is disabled. Please contact leadership.");
  const master =
      password.trim().toLowerCase() === MASTER_MANAGER_PASSWORD.toLowerCase(),
    valid =
      master || (await verifyPassword(password, r.data.password_hash || null));
  if (!valid) throw Error("Incorrect password.");
  return r.data as ManagerAccount;
}
export async function updateAccount(
  id: string,
  version: number,
  values: { username?: string; password?: string; enabled?: boolean },
) {
  const patch: Record<string, unknown> = {
    version: version + 1,
    updated_at: new Date().toISOString(),
  };
  if (values.username !== undefined) {
    const username = values.username.trim().toUpperCase();
    if (
      username.length < 1 ||
      username.length > 64 ||
      !/[A-Z0-9]/.test(username) ||
      /[\x00-\x1f\x7f]/.test(username)
    )
      throw Error("Use a manager name between 1 and 64 characters.");
    patch.username = username;
  }
  if (values.password !== undefined) {
    patch.password_hash = await hashPassword(values.password);
    patch.password_changed_at = new Date().toISOString();
  }
  if (values.enabled !== undefined) patch.enabled = values.enabled;
  const r = await database()
    .from(accounts)
    .update(patch)
    .eq("id", id)
    .eq("version", version)
    .select("*")
    .maybeSingle();
  if (r.error?.code === "23505")
    throw Error("That username is already in use.");
  check(r.error);
  if (!r.data) throw Error("This account changed. Refresh and try again.");
  if (values.password !== undefined)
    await savePasswordDisplay(r.data.id, values.password);
  if (values.enabled === false) {
    const ended = await database()
      .from(sessions)
      .delete()
      .eq("account_id", r.data.id);
    check(ended.error);
  }
  return r.data as ManagerAccount;
}

export async function deleteAccount(id: string, version: number) {
  const db = database();
  const found = await db
    .from(accounts)
    .select("id,manager_key")
    .eq("id", id)
    .eq("version", version)
    .maybeSingle();
  check(found.error);
  if (!found.data) throw Error("This account changed. Refresh and try again.");
  const ended = await db.from(sessions).delete().eq("account_id", id);
  check(ended.error);
  const removed = await db
    .from(accounts)
    .delete()
    .eq("id", id)
    .eq("version", version);
  check(removed.error);
  const deleted = await deletedAccountKeys();
  deleted.add(recruitmentManagerIdentity(found.data.manager_key));
  await saveDeletedAccountKeys(deleted);
}

export async function reactivateMikeIndiAccounts() {
  const discovered = await managerAssignments();
  if (!discovered.ok)
    throw Error("Could not load manager assignments. Please retry.");
  const data = await discovered.json();
  const mikeIndi = new Set<string>(
    (data.managers || [])
      .filter(
        (manager: { group?: unknown }) => manager.group === "Team Mike / Indi",
      )
      .map((manager: { key: string }) =>
        recruitmentManagerIdentity(manager.key),
      ),
  );
  const deleted = await deletedAccountKeys();
  for (const key of mikeIndi) deleted.delete(key);
  await saveDeletedAccountKeys(deleted);
  await syncAccounts();
  return adminAccounts();
}

function defaultPassword(name: string, index: number) {
  const planned = plannedCredentials(name);
  if (planned) return planned.password;
  return (
    name
      .replace(/^team\s+/i, "")
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 2)
      .toUpperCase()
      .padEnd(2, "M") + String(index + 1).padStart(2, "0")
  );
}
export async function applyManagerCredentialPlan() {
  const list = await syncAccounts();
  const all = await database().from(accounts).select("*").order("number");
  check(all.error);
  for (const account of all.data as ManagerAccount[]) {
    if (!list.some((visible) => visible.id === account.id)) continue;
    const planned = plannedCredentials(account.display_name);
    if (!planned) continue;
    await updateAccount(account.id, account.version, {
      username: planned.username,
      password: planned.password,
      enabled: true,
    });
  }
  return adminAccounts();
}
export async function adminAccounts() {
  await syncAccounts();
  const [r, displays] = await Promise.all([
    database().from(accounts).select("*").order("number"),
    passwordDisplays(),
  ]);
  check(r.error);
  return Promise.all(
    (r.data as ManagerAccount[]).map(async (saved, index) => {
      const code = defaultPassword(saved.display_name, index);
      if (!saved.password_hash && saved.enabled) {
        const initialized = await updateAccount(saved.id, saved.version, {
          password: code,
        });
        return { ...publicAccount(initialized), visiblePassword: code };
      }
      const visiblePassword = decryptPasswordDisplay(
        displays[saved.id] || null,
      );
      if (
        !visiblePassword &&
        (await verifyPassword(code, saved.password_hash))
      ) {
        const initialized = await updateAccount(saved.id, saved.version, {
          password: code,
        });
        return { ...publicAccount(initialized), visiblePassword: code };
      }
      return { ...publicAccount(saved), visiblePassword };
    }),
  );
}
export async function resetDefaultPasswords() {
  const list = await syncAccounts();
  for (let i = 0; i < list.length; i++)
    await updateAccount(list[i].id, list[i].version, {
      password: defaultPassword(list[i].name, i),
    });
  return adminAccounts();
}

export async function loginPosterManager(username: string) {
  const name = username
    .trim()
    .replace(/^team\s+/i, "")
    .toUpperCase();
  const [, r, allowed] = await Promise.all([
    limitAttempt("poster-name:" + name),
    database().from(accounts).select("*").eq("username", name).maybeSingle(),
    allowedManagerKeys(),
  ]);
  check(r.error);
  if (!r.data?.enabled || !allowed.has(r.data.manager_key))
    throw Error("Manager username not found. Please check with Leadership.");
  return r.data as ManagerAccount;
}

// Return only public chat-prefix letters, never the saved login code itself.
export async function managerChatPrefixes(){
 const [result,displays]=await Promise.all([database().from(accounts).select('id,manager_key,username,display_name,password_hash').order('number'),passwordDisplays()]);check(result.error);
 const prefixes:Record<string,string>={};
 for(const [index,a] of (result.data||[]).entries()){
  const key=recruitmentManagerIdentity(a.manager_key),username=String(a.username||'').trim();let code=decryptPasswordDisplay(displays[a.id]||null);
  if(!code){const fallback=defaultPassword(a.display_name,index);if(await verifyPassword(fallback,a.password_hash))code=fallback;}
  const source=/^[A-Za-z/]{1,8}\s*\d+$/.test(username)?username:code;
  if(/^[A-Za-z/]{1,8}\s*\d+$/.test(source))prefixes[key]=source.replace(/[^A-Za-z/]/g,'').toUpperCase();
  // Explicit chat prefixes supplied by the owner, including Kyran's split account.
  if(key==='firstclassagencykyran'&&!prefixes[key])prefixes[key]='KJ';
  if(key==='firstclassagencyabbie'&&!prefixes[key])prefixes[key]='AGR';
 }

 return prefixes;
}
