/**
 * E2E smoke test: boots against `npm run dev` (localhost:3000) with the
 * LOCAL Supabase stack. Signs real users in through @supabase/ssr (the
 * same cookie encoding the app uses) and asserts every route renders or
 * redirects as designed.
 *
 * Run:  npx supabase start && npm run dev   (in another terminal)
 *       node scripts/smoke.mjs
 */
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const raw = execSync("npx --yes supabase@latest status --output json", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
const status = JSON.parse(raw.slice(raw.indexOf("{")));
const API = status.API_URL;
const ANON = status.ANON_KEY;
const SERVICE = status.SERVICE_ROLE_KEY;
const BASE = "http://localhost:3000";
const PASSWORD = "test-pass-123";

let passed = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  ✗ ${name}\n      ${err.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

/** Sign in and encode the session exactly the way @supabase/ssr does. */
async function cookiesFor(email) {
  const auth = createClient(API, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`signIn(${email}): ${error.message}`);
  const jar = new Map();
  const server = createServerClient(API, ANON, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) =>
        list.forEach(({ name, value }) =>
          value ? jar.set(name, value) : jar.delete(name),
        ),
    },
  });
  await server.auth.setSession(data.session);
  return [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
}

async function get(path, cookie) {
  const res = await fetch(BASE + path, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });
  // React SSR inserts <!-- --> between adjacent text nodes; strip so
  // substring assertions match what a human sees.
  const body = (await res.text()).replace(/<!-- -->/g, "");
  return { status: res.status, location: res.headers.get("location"), body };
}

const svc = createClient(API, SERVICE, { auth: { persistSession: false } });
const { data: seeded } = await svc
  .from("internships")
  .select("id, title, companies(id, name)")
  .eq("title", "Frontend Developer Intern")
  .limit(1);
const postId = seeded?.[0]?.id;
const companyId = seeded?.[0]?.companies?.id;

// ---------- seed one application so the applicant flows are exercised ----------
// (Idempotent: safe to re-run against the same database.)
const users = (await svc.auth.admin.listUsers({ perPage: 200 })).data.users;
const studentUser = users.find((u) => u.email === "student@kerala.test");
if (!studentUser || !postId) throw new Error("seed accounts/posts missing");

await svc.from("profiles").update({ full_name: "Smoke Applicant" }).eq("id", studentUser.id);
await svc.storage.from("resumes").upload(
  `${studentUser.id}/resume.pdf`,
  Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"),
  { contentType: "application/pdf", upsert: true },
);
await svc.from("students").upsert(
  {
    user_id: studentUser.id,
    resume_path: `${studentUser.id}/resume.pdf`,
    resume_name: "resume.pdf",
    college: "CET Trivandrum",
    course: "B.Tech CSE",
    district: "Ernakulam",
  },
  { onConflict: "user_id" },
);
await svc.from("applications").upsert(
  {
    internship_id: postId,
    student_user_id: studentUser.id,
    resume_path: `${studentUser.id}/resume.pdf`,
    resume_name: "resume.pdf",
  },
  { onConflict: "internship_id,student_user_id", ignoreDuplicates: true },
);

const studentCookie = await cookiesFor("student@kerala.test");
const companyCookie = await cookiesFor("demo@company.com");
const adminCookie = await cookiesFor("admin@kerala.test");

console.log("\nSmoke test against", BASE, "\n");

// ---------- public browsing ----------
console.log("Public pages");
await check("home renders the sign-in wall", async () => {
  const r = await get("/");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Continue with Google"), "Google button missing on /");
  assert(r.body.includes("Find your next"), "no headline copy");
  assert(r.body.includes("Sign up"), "signup link missing");
});

await check("signed-in home renders latest internship cards", async () => {
  const r = await get("/", studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("/internships/"), "no internship card");
  assert(r.body.includes("stipend") || r.body.includes("₹"), "payment not shown");
});

await check("search page lists seeded posts", async () => {
  const r = await get("/internships");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("internships found"), "no result count");
  assert(r.body.includes("Backend Developer Intern"), "seeded post missing");
});

await check("filter: district=Ernakulam", async () => {
  const r = await get("/internships?district=Ernakulam");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Infopark"), "Ernakulam park missing");
  assert(!r.body.includes("Technopark"), "Thiruvananthapuram post leaked in");
});

await check("filter: payment=free", async () => {
  const r = await get("/internships?payment=free");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Web Development Intern"), "free post missing");
  assert(!r.body.includes("Frontend Developer Intern"), "paid post leaked in");
});

await check("keyword search: q=react (ILIKE)", async () => {
  const r = await get("/internships?q=react");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Frontend Developer Intern"), "ILIKE miss");
});

await check("filter: mode=remote + duration", async () => {
  const r = await get("/internships?mode=remote&duration=short");
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("internships found"), "no count");
});

await check("detail page renders payment + apply sidebar", async () => {
  assert(postId, "fixture missing");
  const r = await get(`/internships/${postId}`);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Frontend Developer Intern"), "title missing");
  assert(r.body.includes("₹8,000"), "amount missing");
  assert(r.body.includes("Log in to apply"), "anon CTA missing");
});

await check("bogus internship id -> 404", async () => {
  const r = await get("/internships/11111111-2222-3333-4444-555555555555");
  assert(r.status === 404, `status ${r.status}`);
});

await check("company page renders", async () => {
  const r = await get(`/companies/${companyId}`);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Infolabs Technologies"), "name missing");
});

await check("login + signup render", async () => {
  const login = await get("/login");
  const signup = await get("/signup");
  assert(login.status === 200 && signup.status === 200, "auth pages down");
  assert(
    login.body.includes("Continue with Google"),
    "Google button missing on /login",
  );
  assert(
    signup.body.includes("Continue with Google"),
    "Google button missing on /signup",
  );
});

await check("unknown route -> 404 page", async () => {
  const r = await get("/definitely-not-a-page");
  assert(r.status === 404, `status ${r.status}`);
});

// ---------- anonymous guards ----------
console.log("\nAnonymous guards");
for (const [path, dest] of [
  ["/profile", "/login"],
  ["/applications", "/login"],
  ["/company", "/login"],
  ["/admin", "/login"],
  ["/choose-role", "/login"],
]) {
  await check(`anon ${path} -> ${dest}`, async () => {
    const r = await get(path);
    assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
    assert(
      (r.location ?? "").includes(dest),
      `redirected to ${r.location}`,
    );
  });
}

// ---------- student ----------
console.log("\nStudent (student@kerala.test)");
await check("/profile renders", async () => {
  const r = await get("/profile", studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("My profile"), "heading missing");
  assert(r.body.includes("student@kerala.test"), "email missing");
});
await check("/profile/edit renders form", async () => {
  const r = await get("/profile/edit", studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Resume (PDF"), "resume field missing");
});
await check("/applications renders", async () => {
  const r = await get("/applications", studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("My applications"), "heading missing");
});
await check("student blocked from /admin (-> /)", async () => {
  const r = await get("/admin", studentCookie);
  assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
  assert((r.location ?? "").endsWith("/"), `redirected to ${r.location}`);
});
await check("student blocked from /company (-> /)", async () => {
  const r = await get("/company", studentCookie);
  assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
  assert((r.location ?? "").endsWith("/"), `redirected to ${r.location}`);
});
await check("confirmed student bounced from /choose-role (-> /)", async () => {
  const r = await get("/choose-role", studentCookie);
  assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
  assert((r.location ?? "").endsWith("/"), `redirected to ${r.location}`);
});

// ---------- company ----------
console.log("\nCompany (demo@company.com)");
await check("/company dashboard renders 12 posts", async () => {
  const r = await get("/company", companyCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Infolabs Technologies"), "name missing");
  assert(r.body.includes("Your posts (12)"), `post count missing`);
  assert(r.body.includes("Approved"), "approved badge missing");
});
await check("/company/posts/new renders form", async () => {
  const r = await get("/company/posts/new", companyCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Payment type"), "payment field missing");
});
await check("/company/profile/edit renders", async () => {
  const r = await get("/company/profile/edit", companyCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Company name"), "name field missing");
});
await check("/company/[id]/applicants renders", async () => {
  const r = await get(`/company/${companyId}/applicants`, companyCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Applicants"), "heading missing");
});
await check("company blocked from /profile (-> /company)", async () => {
  const r = await get("/profile", companyCookie);
  assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
  assert((r.location ?? "").includes("/company"), `redirected to ${r.location}`);
});

// ---------- admin ----------
console.log("\nAdmin (admin@kerala.test)");
await check("/admin renders approval queue", async () => {
  const r = await get("/admin", adminCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Awaiting approval"), "queue missing");
  assert(r.body.includes("All companies"), "table missing");
});
await check("admin blocked from /profile (-> /admin)", async () => {
  const r = await get("/profile", adminCookie);
  assert(r.status >= 300 && r.status < 400, `status ${r.status}`);
  assert((r.location ?? "").includes("/admin"), `redirected to ${r.location}`);
});

// ---------- application flows (regressions for H1/H2/L1/L5) ----------
console.log("\nApplication flows");
await check("applicants page shows the applicant's name (H1)", async () => {
  const r = await get(`/company/${companyId}/applicants`, companyCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Smoke Applicant"), "applicant name missing");
  assert(r.body.includes("Frontend Developer Intern"), "post section missing");
});

await check("applicants ?post= filter scopes to one post (L1)", async () => {
  const r = await get(
    `/company/${companyId}/applicants?post=${postId}`,
    companyCookie,
  );
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Frontend Developer Intern"), "filtered post missing");
  const bogus = await get(
    `/company/${companyId}/applicants?post=11111111-2222-3333-4444-555555555555`,
    companyCookie,
  );
  assert(bogus.status === 200, `status ${bogus.status}`);
  assert(bogus.body.includes("No posts match this filter"), "filter empty state missing");
});

await check("detail page shows 'already applied' (L5)", async () => {
  const r = await get(`/internships/${postId}`, studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Applied to this internship"), "applied state missing");
  assert(!r.body.includes("Apply now"), "apply button still shown after applying");
});

await check("applicant still sees their application + post while open", async () => {
  const r = await get("/applications", studentCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("Frontend Developer Intern"), "applied post missing");
});

await check("closing the post breaks neither page (H2)", async () => {
  await svc.from("internships").update({ status: "closed" }).eq("id", postId);
  try {
    const r = await get("/applications", studentCookie);
    assert(r.status === 200, `applications status ${r.status}`);
    assert(r.body.includes("Frontend Developer Intern"), "applied post missing while closed");

    const d = await get(`/internships/${postId}`, studentCookie);
    assert(d.status === 200, `detail status ${d.status} for the applicant`);
    assert(d.body.includes("Closed"), "closed badge missing");

    const a = await get(`/internships/${postId}`);
    assert(a.status === 404, `anon sees closed post as ${a.status}`);
  } finally {
    await svc.from("internships").update({ status: "open" }).eq("id", postId);
  }
});

// ---------- OAuth role claim (/choose-role) ----------
console.log("\nOAuth role claim (/choose-role)");
const oauthStamp = Date.now();
const oauthEmail = `oauth-smoke-${oauthStamp}@test.local`;
{
  const { error } = await svc.auth.admin.createUser({
    email: oauthEmail,
    password: PASSWORD,
    email_confirm: true,
    // Exactly the metadata Google sends: a name, and no role.
    user_metadata: { full_name: "OAuth Smoke" },
  });
  assert(!error, `createUser(oauth): ${error?.message}`);
}
const oauthCookie = await cookiesFor(oauthEmail);

await check("unconfirmed user sees the claim page", async () => {
  const r = await get("/choose-role", oauthCookie);
  assert(r.status === 200, `status ${r.status}`);
  assert(r.body.includes("One last step"), "heading missing");
  assert(r.body.includes("OAuth Smoke"), "signed-in name missing");
  assert(r.body.includes("change this later"), "warning missing");
});

console.log(`\n${passed} passed, ${failures.length} failed\n`);
if (failures.length) process.exit(1);
