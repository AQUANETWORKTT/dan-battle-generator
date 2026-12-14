import {queueTeamPosterPreparation} from "@/lib/team-poster-preparation";
import {invalidatePortalData} from '@/lib/manager-portal-cache';
import { NextResponse } from "next/server";
import { submissionsSupabase } from "@/lib/submissions-supabase";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SETTINGS_NAME = "manager-assignment-settings";
const GROUPS = ["Team Dan / James", "Team Mike / Indi", "Exempt", "Trident", "Horizon", "Paradise", "Aqua", "Aqua Sub Agency", "Respawn", "Recruitment", "New Managers", "Excluded"] as const;
const PRESET_EXCLUDED_MANAGER_KEYS = ["jamesaquaagency", "teddie1", "teamalf", "firstclassagencyalf", "firstclassagencydan", "teamdan", "firstclassagencyjenson", "firstclassagencyjacob", "teamjacob", "cscott1232005", "trident125", "firstclassindi", "firstclassagencyindi", "teritilcock1994"];
const RETIRED_MANAGER_KEYS = new Set(["bmwe46320dhotmailcouk"]);
const MANAGER_DISPLAY_NAMES: Record<string, string> = { firstclassagencykyran: "Kyran", firstclassagencykyranash: "Ash", georgialilyglow: "G", teamgeorgialilyglow: "G", lisaruss1988: "Lisa", teamlisaruss1988: "Lisa" };
type Group = (typeof GROUPS)[number];
type CreatorStat = Record<string, unknown>;
type SavedAssignments = { managerGroups: Record<string, Group>; managerNames: Record<string, string>; deletedManagers: string[]; ownerManagers: string[]; assignedAt: Record<string, string>; recruitmentAdjustments: Record<string, number>; recruitmentAdjustmentMonths:Record<string,string>; bTierManagers: string[]; managerParents: Record<string,string> };

function clean(value: unknown) { return String(value || "").trim(); }
function key(value: unknown) {
  const normalized = clean(value).toLowerCase().replace(/[^a-z0-9]/g, "");
  return ["kaydenmads", "firstclassagencykaydenoutlookcom"].includes(normalized) ? "firstclassagencykaydenoutlookcom" : normalized;
}
function managerRaw(row: CreatorStat) { return clean(row.manager_email || row.creator_network_manager || row["Creator Network manager"] || row.email); }
function managerName(raw: string) {
  if (key(raw) === "firstclassagencykaydenoutlookcom") return "Team Kayden";
  const configuredName = MANAGER_DISPLAY_NAMES[key(raw).replace(/(outlook|gmail|mail)com$/, "")];
  if (configuredName) return `Team ${configuredName}`;
  const local = raw.split("@")[0].replace(/^firstclassagency[_.-]?/i, "").replace(/[_.-]?(aquaagency|respawnagency|paradiseagency)$/i, "").replace(/[_.-]+/g, " ").trim();
  return local ? `Team ${local.split(" ").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ")}` : "Unassigned";
}
function defaultGroup(row: CreatorStat): Group {
  const manager = key(managerRaw(row));
  const source = `${row.team || ""} ${row.group_name || ""} ${row.agency || ""}`.toLowerCase();
  // The new Aqua uses its explicit upload group. Generic Aqua and Trident
  // records remain separate legacy groups and must never be migrated here.
  if([row.team,row.group_name,row.agency,row['Group']].some(value=>clean(value).toLowerCase().replace(/[\s_-]+/g,' ')==='aqua sub agency'))return 'Aqua Sub Agency';
  // Recruitment accounts are managed by Respawn owners. Their creators must
  // be available to Respawn's diamond and hours Top 5 posters.
  if (/(glenifarr|glenitar|jbollins997|lagsturbo|resili3recruits|resilientrecruits|mattyhorner60)/.test(manager)) return "Respawn";
  if (/(trident125gmailcom|trident125mailcom)/.test(manager) || source.includes("trident")) return "Trident";
  if (/(hannakingismail92|stormlive)/.test(manager) || /(storm|strive|horizon)/.test(source)) return "Horizon";
  if (/(firstclassagencydan|firstclassagencymikeindi|mikeindi)/.test(manager) || source.includes("exempt")) return "Exempt";
  if (/(cjtokens1237|teamalf|firstclassagencyalf|firstclassagencyabbie|firstclassagencyolivia|sjm20101|firstclassagencypaige|jasminabidzane|connorfirstclass|brandyfalconer35|fearnegurry1|demileawebster7|louisesquelch|ashwalbridge|candiceaquaagency|firstclassagencykyran|kbon03|kaybon03)/.test(manager)) return "Team Dan / James";
  if (/(mikehalesjb|zaliheyoncu|firstclassagencykayden|xaramills17|rachellouise18|firstclassagencylauren|liamproctor04|abbidl|kishaunnolan1|calliecrawford14|megan25121990)/.test(manager)) return "Team Mike / Indi";
  if (source.includes("paradise")) return "Paradise";
  if (source.includes("respawn")) return "Respawn";
  if (source.includes("aqua")) return "Aqua";
  return "New Managers";
}
function normalize(input: unknown): SavedAssignments {
  const value = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const managerGroups: Record<string, Group> = {};
  const managerNames: Record<string, string> = {};
  for (const [manager, group] of Object.entries(value.managerGroups as Record<string, unknown> || {})) {
    const renamedGroup = group === "Team Dan" ? "Team Dan / James" : group;
    if (GROUPS.includes(renamedGroup as Group)) managerGroups[key(manager)] = renamedGroup as Group;
  }
  for (const [manager, name] of Object.entries(value.managerNames as Record<string, unknown> || {})) {
    const displayName = clean(name);
    if (displayName) managerNames[key(manager)] = displayName;
  }
  const deletedManagers = Array.isArray(value.deletedManagers) ? value.deletedManagers.map(key).filter(Boolean) : [];
  const ownerManagers = Array.isArray(value.ownerManagers) ? value.ownerManagers.map(key).filter(Boolean) : [];
  const assignedAt: Record<string, string> = {};
  for (const [manager, timestamp] of Object.entries(value.assignedAt as Record<string, unknown> || {})) {
    const savedTimestamp = clean(timestamp);
    if (savedTimestamp) assignedAt[key(manager)] = savedTimestamp;
  }
  const recruitmentAdjustments: Record<string, number> = {};
  for (const [manager, adjustment] of Object.entries(value.recruitmentAdjustments as Record<string, unknown> || {})) {
    const amount = Number(adjustment);
    if (Number.isInteger(amount) && amount !== 0) recruitmentAdjustments[key(manager)] = amount;
  }
  const recruitmentAdjustmentMonths:Record<string,string>={};
  for(const [manager,month] of Object.entries(value.recruitmentAdjustmentMonths as Record<string,unknown>||{}))if(/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month)))recruitmentAdjustmentMonths[key(manager)]=String(month);
  const bTierManagers = Array.isArray(value.bTierManagers) ? [...new Set(value.bTierManagers.map(key).filter(Boolean))] : [];
  const managerParents: Record<string,string> = {};
  for (const [child,parent] of Object.entries(value.managerParents as Record<string,unknown> || {})) {
    const childKey=key(child), parentKey=key(parent);
    if (!childKey || !parentKey || childKey===parentKey || deletedManagers.includes(childKey) || deletedManagers.includes(parentKey)) continue;
    let ancestor=parentKey;const seen=new Set([childKey]);let cycle=false;
    while(ancestor){if(seen.has(ancestor)){cycle=true;break}seen.add(ancestor);ancestor=managerParents[ancestor]}
    if(!cycle)managerParents[childKey]=parentKey;
  }
  return { managerGroups, managerNames, deletedManagers, ownerManagers, assignedAt, recruitmentAdjustments, recruitmentAdjustmentMonths, bTierManagers, managerParents };
}

export async function GET() {
  const { data: settings, error: settingsError } = await submissionsSupabase.from("poster_templates").select("template_json").eq("name", SETTINGS_NAME).maybeSingle();
  if (settingsError) return NextResponse.json({ error: settingsError.message }, { status: 500 });
  const assignments = normalize((settings?.template_json as Record<string, unknown> | null)?.assignments);
  const deleted = new Set(assignments.deletedManagers);
  const { data: latestRows, error: latestError } = await submissionsSupabase.from("creator_daily_stats").select("stat_date").order("stat_date", { ascending: false }).limit(1);
  const statDate = clean(latestRows?.[0]?.stat_date);
  if (latestError || !statDate) return NextResponse.json({ error: latestError?.message || "No uploaded Creator Intelligence data." }, { status: 500 });
  const monthStartDate = `${statDate.slice(0, 7)}-01`;
  const rows: CreatorStat[] = [];
  for (let from = 0, hasMore = true; hasMore; from += 1000) {
    const { data, error } = await submissionsSupabase
      .from("creator_daily_stats")
      .select("*")
      .gte("stat_date", monthStartDate)
      .lte("stat_date", statDate)
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const page = (data || []) as CreatorStat[];
    rows.push(...page);
    hasMore = page.length === 1000;
  }
  const managers = new Map<string, { key: string; name: string; group: Group; email: string }>();
  for (const row of rows) {
    const manager = key(managerRaw(row));
    if (RETIRED_MANAGER_KEYS.has(manager)) continue;
    if (manager && !deleted.has(manager) && !managers.has(manager)) managers.set(manager, { key: manager, name: assignments.managerNames[manager] || managerName(managerRaw(row)), group: /(glenifarr|glenitar|jbollins997|lagsturbo|resili3recruits|resilientrecruits|mattyhorner60)/.test(manager) ? "Respawn" : assignments.managerGroups[manager] || (PRESET_EXCLUDED_MANAGER_KEYS.some((excluded) => manager.includes(excluded)) ? "Excluded" : defaultGroup(row)), email: managerRaw(row) });
  }
  for (const [manager, group] of Object.entries(assignments.managerGroups)) if (!RETIRED_MANAGER_KEYS.has(manager) && !deleted.has(manager) && !managers.has(manager)) managers.set(manager, { key: manager, name: assignments.managerNames[manager] || `Team ${manager}`, group, email: manager });
  const managerList = [...managers.values()].sort((a, b) => a.name.localeCompare(b.name));
  const managerGroups = Object.fromEntries(managerList.map((manager) => [manager.key, manager.group]));
  return NextResponse.json({ statDate, groups: GROUPS, managers: managerList, managerGroups, assignments });
}

export async function PUT(request: Request) {
  try {
    const input = (await request.json())?.assignments;
    const { data: existing, error: readError } = await submissionsSupabase.from("poster_templates").select("template_json").eq("name", SETTINGS_NAME).maybeSingle();
    if(readError)throw Error(readError.message);
    const previous=(existing?.template_json as {assignments?:Record<string,unknown>}|null)?.assignments||{};
    const assignments = normalize({ ...previous, ...input });
    const { error } = await submissionsSupabase.from("poster_templates").upsert({ name: SETTINGS_NAME, template_json: { assignments }, background_url: null, updated_at: new Date().toISOString() }, { onConflict: "name" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    invalidatePortalData();
    await queueTeamPosterPreparation(new URL(request.url).origin);
    return NextResponse.json({ assignments });
  } catch { return NextResponse.json({ error: "Invalid assignment data." }, { status: 400 }); }
}
