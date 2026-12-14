import {assignedJuniorKeys} from '@/lib/manager-junior-keys';
import {isTestManager,TEST_SOURCE_KEY} from "@/lib/manager-test-preview";
import {loadManagerLeaderboard} from '@/lib/manager-leaderboard-server';
import {
  listReminders,
  saveReminder,
  removeReminder,
  reminderDue,
} from "@/lib/manager-reminders";
import { POSTER_COOKIE, posterSessionToken } from "@/lib/poster-generator-auth";
import {
  MANAGER_POSTER_ONLY,
  MANAGER_POSTER_COOKIE,
  fullManagerAccess,
  KJB_PREVIEW_ACCESS,
} from "@/lib/manager-portal-mode";
import { database } from "@/lib/creator-api-search/db";
import { recruitmentManagerIdentity } from "@/lib/recruitment-manager-aliases";
import { GET as recruitmentLeaderboard } from "@/app/api/data-analysis/recruitment-leaderboard/route";
import { NextRequest, NextResponse } from "next/server";
import {
  SEARCH_COOKIE,
  searchSessionValid,
} from "@/lib/creator-api-search/auth";
import {
  MANAGER_COOKIE,
  accountForSession,
  createSession,
  endSession,
  loginManager,
  publicAccount,
  syncAccounts,
  updateAccount,
  adminAccounts,
  applyManagerCredentialPlan,
  deleteAccount,
  reactivateMikeIndiAccounts,
  resetDefaultPasswords,
  managerAndJuniorKeys,
} from "@/lib/manager-portal";
import { loginActivity, londonDate } from "@/lib/manager-login-activity";
import { loadCreatorDevelopment } from "@/lib/creator-development-server";
import { loadInactiveCreators } from "@/lib/inactive-creators";
import { loadOverview, loadOverviewSnapshot } from "@/lib/manager-overview-server";
import {
  unmanagedCreators,
  saveUnmanagedCreators,
  type UnmanagedCreator,
} from "@/lib/unmanaged-creators";
export const dynamic = "force-dynamic";
async function handle(
  req: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  const { action } = await context.params;
  const json = (data: unknown, status = 200) =>
    NextResponse.json(data, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  if (process.env.SITE_MODE === "atlas" || process.env.SITE_MODE === "events")
    return json({ error: "Not found" }, 404);
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    if (
      origin &&
      origin !==
        req.nextUrl.protocol +
          "//" +
          (req.headers.get("host") || req.nextUrl.host)
    )
      return json({ error: "Origin not allowed" }, 403);
  }
  try {
    const token = req.cookies.get(MANAGER_COOKIE)?.value;
    const session = async (a: Parameters<typeof createSession>[0]) => {
      const response = json({ account: publicAccount(a) });
      response.cookies.set(MANAGER_COOKIE, await createSession(a), {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      });
      return response;
    };
    if (action === "poster-login" && req.method === "POST") {
      const posterToken = posterSessionToken();
      if (!posterToken)
        return json({ error: "Poster access is not configured." }, 503);
      const response = json({ ok: true });
      response.cookies.set(POSTER_COOKIE, posterToken, {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 86400,
      });
      response.cookies.set(MANAGER_COOKIE, "", { path: "/", maxAge: 0 });
      response.cookies.set(MANAGER_POSTER_COOKIE, "", { path: "/", maxAge: 0 });
      return response;
    }
    if (action === "login" && req.method === "POST") {
      const b = await req.json();
      if (
        typeof b.username !== "string" ||
        typeof b.password !== "string" ||
        b.username.length > 64 ||
        b.password.length > 128
      )
        return json({ error: "Enter your username and password." }, 400);
      return session(
        await loginManager(
          b.username,
          b.password,
          req.headers.get("x-forwarded-for")?.split(",")[0] || "local",
        ),
      );
    }
    if (action === "kjb-login" && req.method === "POST") {
      if (!KJB_PREVIEW_ACCESS)
        return json({ error: "Access unavailable." }, 403);
      const b = await req.json();
      if (typeof b.password !== "string" || b.password.length > 128)
        return json({ error: "Enter your password." }, 400);
      const a = await loginManager(
        "KJB",
        b.password,
        req.headers.get("x-forwarded-for")?.split(",")[0] || "local",
      );
      if (!fullManagerAccess(a))
        return json({ error: "Access unavailable." }, 403);
      return session(a);
    }
    if (action === "logout" && req.method === "POST") {
      await endSession(token);
      await endSession(req.cookies.get(MANAGER_POSTER_COOKIE)?.value);
      const r = json({ ok: true });
      r.cookies.set(MANAGER_COOKIE, "", { path: "/", maxAge: 0 });
      r.cookies.set(MANAGER_POSTER_COOKIE, "", { path: "/", maxAge: 0 });
      r.cookies.set(POSTER_COOKIE, "", { path: "/", maxAge: 0 });
      return r;
    }
    if (action === "unmanaged") {
      const ownerRequested=req.nextUrl.searchParams.get('scope')==='owner';
      const owner=ownerRequested&&searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value);
      if(ownerRequested&&!owner)return json({error:'Owner access required.'},403);
      const account=await accountForSession(token)||await accountForSession(req.cookies.get(MANAGER_POSTER_COOKIE)?.value);
      if(!owner&&!account)return json({error:'Please sign in.'},401);
      const own=(managerKey:string)=>Boolean(account&&recruitmentManagerIdentity(managerKey)===recruitmentManagerIdentity(account.manager_key));
      const visible=(await unmanagedCreators()).filter(item=>owner||own(item.managerKey));
      if (req.method === "GET") return json({ records: visible });
      const body = await req.json();
      const all = await unmanagedCreators();
      if (body.action === "return") {
        const target = all.find((item) => item.id === body.id);
        if (!target) return json({ records: visible });
        if (!owner && !own(target.managerKey))
          return json({ error: "Not allowed." }, 403);
        return json({
          records: (
            await saveUnmanagedCreators(
              all.filter((item) => item.id !== target.id),
            )
          ).filter((item) => owner || own(item.managerKey)),
        });
      }
      if (body.action === "move") {
        if (
          !body.creator ||
          typeof body.creator.id !== "string" ||
          typeof body.creator.username !== "string" ||
          typeof body.creator.managerKey !== "string" ||
          !["leave-request", "no-contact", "away", "other"].includes(
            body.reason,
          )
        )
          return json({ error: "Invalid creator." }, 400);
        if (!owner && !own(body.creator.managerKey))
          return json({ error: "Not allowed." }, 403);
        const existing=all.find(item=>item.id===body.creator.id);
        if(!owner&&existing&&!own(existing.managerKey))return json({error:'Not allowed.'},403);
        let creator=body.creator;
        if(!owner){
          const overview=await loadOverview(account!.manager_key);
          const assigned=overview.creators.find(item=>item.id===body.creator.id&&own(item.managerKey));
          if(!assigned)return json({error:'This creator is not assigned to your team.'},403);
          creator=assigned;
        }
        const note =
          typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
        if (body.reason === "other" && !note)
          return json(
            { error: "Add a reason before moving this creator." },
            400,
          );
        const record: UnmanagedCreator = {
          id: creator.id,
          username: creator.username,
          managerKey: owner?creator.managerKey:account!.manager_key,
          reason: body.reason,
          ...(note ? { note } : {}),
          hoursAtMove: Number(creator.hours) || 0,
          createdAt: new Date().toISOString(),
        };
        const next = [...all.filter((item) => item.id !== record.id), record];
        return json({
          records: (await saveUnmanagedCreators(next)).filter(
            (item) => owner || own(item.managerKey),
          ),
        });
      }
      return json({ error: "Not allowed." }, 405);
    }
    if (
      action === "reminder-admin" ||
      action === "accounts" ||
      action === "agency-overview" ||
      action === "agency-inactive" ||
      action === "agency-development" ||
      action === "login-activity" ||
      action === "defaults"
    ) {
      if (!searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value))
        return json(
          { error: "Please sign in through Leadership to manage accounts." },
          401,
        );
      if (action === "reminder-admin") {
        const managers = await syncAccounts();
        if (req.method === "GET")
          return json({ reminders: await listReminders(), managers });
        if (req.method === "POST") {
          const b = await req.json();
          if (b.remove) {
            await removeReminder(b.remove);
            return json({ ok: true });
          }
          return json({
            reminder: await saveReminder(
              b,
              managers.map((m) => m.managerKey),
            ),
          });
        }
        return json({ error: "Not allowed" }, 405);
      }
      if (action === "login-activity" && req.method === "GET")
        return json(
          await loginActivity(
            req.nextUrl.searchParams.get("day") || londonDate(),
          ),
        );
      if (action === "agency-development" && req.method === "GET")
        return json(await loadCreatorDevelopment(null));
      if (action === "agency-inactive" && req.method === "GET")
        return json(await loadInactiveCreators(null));
      if (action === "defaults" && req.method === "POST")
        return json({ accounts: await resetDefaultPasswords() });
      if (req.method === "GET")
        return json(
          action === "accounts"
            ? { accounts: await adminAccounts() }
            : await loadOverviewSnapshot(true),
        );
      if (action === "accounts" && req.method === "POST") {
        const b = await req.json();
        if (b.action === "reactivate-mike-indi")
          return json({ accounts: await reactivateMikeIndiAccounts() });
        if (b.action === "apply-credential-plan")
          return json({ accounts: await applyManagerCredentialPlan() });
        if (b.action === "delete") {
          if (typeof b.id !== "string" || !Number.isSafeInteger(b.version))
            return json({ error: "Invalid account deletion." }, 400);
          await deleteAccount(b.id, b.version);
          return json({ deleted: b.id });
        }
        if (
          typeof b.id !== "string" ||
          !Number.isSafeInteger(b.version) ||
          b.version < 0 ||
          typeof b.username !== "string" ||
          typeof b.enabled !== "boolean" ||
          (b.password !== undefined && typeof b.password !== "string")
        )
          return json({ error: "Invalid account update." }, 400);
        return json({
          account: publicAccount(
            await updateAccount(b.id, b.version, {
              username: b.username,
              enabled: b.enabled,
              ...(b.password ? { password: b.password } : {}),
            }),
          ),
        });
      }
      return json({ error: "Not allowed" }, 405);
    }
    const account = await accountForSession(token);
    if (!account)
      return json({ error: "Please sign in to your manager account." }, 401);
    if (MANAGER_POSTER_ONLY && !fullManagerAccess(account))
      return json(
        {
          error:
            "This section is temporarily unavailable. Please use the poster generator.",
        },
        403,
      );
    if (action === "reminders" && req.method === "GET")
      return json({
        reminders: (await listReminders()).filter(
          (r) =>
            reminderDue(r) &&
            (r.all || r.managerKeys.includes(account.manager_key)),
        ),
      });
    const managedKeys = await managerAndJuniorKeys(account.manager_key);
    if (action === "inactive" && req.method === "GET")
      return json(await loadInactiveCreators(managedKeys));
    if (action === "leaderboard" && req.method === "GET") {
      const saved = await database()
        .from("poster_templates")
        .select("template_json")
        .eq("name", "manager-assignment-settings")
        .maybeSingle();
      if (saved.error) throw Error(saved.error.message);
      const bTier = (saved.data?.template_json?.assignments?.bTierManagers ||
          []) as string[],
        tier = bTier.some(
          (key) => recruitmentManagerIdentity(key) === account.manager_key,
        )
          ? "B"
          : "A",
        result = await loadManagerLeaderboard(tier);
      return json(result);
    }
    if (action === "development" && req.method === "GET")
      return json(await loadCreatorDevelopment(managedKeys));
    if (action === "overview" && req.method === "GET") {
      const assignments=await database().from('poster_templates').select('template_json').eq('name','manager-assignment-settings').maybeSingle();
      if(assignments.error)throw Error(assignments.error.message);
      const parents=assignments.data?.template_json?.assignments?.managerParents||{}, root=isTestManager(account.manager_key)?TEST_SOURCE_KEY:account.manager_key;
      return json({
        ...(await loadOverview(managedKeys)),
        testPreview:isTestManager(account.manager_key),
        quoteSeed: Number(account.number),
        executiveKey: root,
        juniorManagerKeys: assignedJuniorKeys(managedKeys,parents,root),
      });
    }
    return json({ error: "Not found" }, 404);
  } catch (e) {
    return json(
      {
        error:
          e instanceof Error ? e.message : "Unable to complete this request.",
      },
      400,
    );
  }
}
export const GET = handle;
export const POST = handle;
