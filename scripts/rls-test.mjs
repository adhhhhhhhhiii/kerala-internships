/**
 * RLS / security integration tests against the LOCAL Supabase stack.
 *
 * Run:  npx supabase start   (first run pulls images + applies migrations)
 *       npm run test:rls
 *
 * What it proves, using real JWTs through PostgREST/Storage — the exact
 * surface the browser talks to:
 *   1. anon sees only open posts of approved companies
 *   2. students can't read each other's profiles or escalate to admin
 *   3. resumes: own-folder writes only, cross-user reads blocked,
 *      only the applied-to company can fetch one
 *   4. companies can't self-verify; DB CHECKs enforce payment rules
 *   5. applications: unique constraint, status locked to the company
 *   6. resume_path hardening: own-folder only, real file required,
 *      storage updates stay PDF/5MB (review findings F1/F3)
 *   7. visibility: applicant names to their company, posts stay
 *      readable after closing, students can't create companies
 *      (review findings H1/H2/F4), rejecting a company revokes
 *      everything (review finding F2)
 *   8. OAuth (Google) signups: born as an unconfirmed 'student', one
 *      student -> (student|company) claim, then frozen again; admin
 *      and the role_confirmed flag stay unreachable
 *   9. advertising: only running ads are public, students can neither
 *      read nor write ads / ad_events / the ads bucket, telemetry is
 *      de-duplicated and only admins see the totals
 */
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

// ---------- local stack connection details ----------
function supabaseStatus() {
  let raw;
  try {
    raw = execSync("npx --yes supabase@latest status --output json", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    raw = execSync("npx --yes supabase@latest status", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  }
  // npm may prepend warnings; find the JSON (or key: value lines)
  const jsonStart = raw.indexOf("{");
  if (jsonStart >= 0) {
    try {
      return JSON.parse(raw.slice(jsonStart));
    } catch {
      /* fall through to text parsing */
    }
  }
  const get = (name) =>
    raw.match(new RegExp(`${name}:\\s*(\\S+)`, "i"))?.[1] ?? null;
  return {
    API_URL: get("API URL") ?? get("api url"),
    ANON_KEY: get("ANON KEY") ?? get("anon key"),
    SERVICE_ROLE_KEY: get("SERVICE ROLE KEY") ?? get("service_role key"),
  };
}

const status = supabaseStatus();
const URL_ =
  status.API_URL ?? status.apiURL ?? status.STUDIO_URL ?? "http://127.0.0.1:54321";
const ANON = status.ANON_KEY ?? status.anon_key;
const SERVICE = status.SERVICE_ROLE_KEY ?? status.service_role_key;
if (!ANON || !SERVICE) {
  console.error("Could not read keys from `supabase status`.");
  console.error(status);
  process.exit(2);
}

const admin = createClient(URL_, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- tiny test harness ----------
let passed = 0;
const failures = [];
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures.push({ name, err });
    console.log(`  ✗ ${name}\n      ${err.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// ---------- fixtures ----------
const stamp = Date.now();
const mkUser = async (email, role) => {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: "test-pass-123",
    email_confirm: true,
    user_metadata: { role },
  });
  if (error) throw new Error(`createUser(${email}): ${error.message}`);
  return data.user;
};

async function sessionFor(user) {
  // Sign in on a THROWAWAY anon client: a session stored on the
  // service-role client would make it send the user's JWT afterwards.
  const authClient = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({
    email: user.email,
    password: "test-pass-123",
  });
  if (error) throw new Error(`signIn(${user.email}): ${error.message}`);
  const client = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Awaited: without it the first query can fire before the token is
  // installed, and RLS then sees auth.uid() as null (0 rows).
  await client.auth.setSession(data.session);
  return client;
}

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

console.log("\nRLS/security tests against", URL_, "\n");

// ---------- setup ----------
const studentA = await mkUser(`studenta-${stamp}@test.local`, "student");
const studentB = await mkUser(`studentb-${stamp}@test.local`, "student");
const company1 = await mkUser(`company1-${stamp}@test.local`, "company"); // will be approved
const company2 = await mkUser(`company2-${stamp}@test.local`, "company"); // stays pending

const sA = await sessionFor(studentA);
const sB = await sessionFor(studentB);
const c1 = await sessionFor(company1);
const c2 = await sessionFor(company2);

// Companies (created directly: the app's createCompany action does the
// same insert through RLS; here we seed quickly with service role).
const mkCompany = async (ownerId, name, status) => {
  const { data, error } = await admin
    .from("companies")
    .insert({
      owner_user_id: ownerId,
      name,
      description: `${name} builds web and mobile products for clients across Kerala.`,
      district: "Ernakulam",
      status,
    })
    .select("id")
    .single();
  if (error) throw new Error(`company: ${error.message}`);
  return data.id;
};
const company1Id = await mkCompany(company1.id, `Acme Test ${stamp}`, "approved");
const company2Id = await mkCompany(company2.id, `Pending Co ${stamp}`, "pending");

// Internships: one open at approved company, one closed, one at pending company.
// Track them so cleanup at the end never crowds out seeded data on the home page.
const createdPostIds = [];
const mkPost = async (companyId, overrides = {}) => {
  const { data, error } = await admin
    .from("internships")
    .insert({
      company_id: companyId,
      title: "Backend Intern",
      description:
        "Work on REST APIs, background jobs and Postgres schema design with our team.",
      skills: "Python, SQL, Docker",
      district: "Ernakulam",
      mode: "onsite",
      duration_weeks: 8,
      payment_type: "stipend",
      amount: 8000,
      status: "open",
      ...overrides,
    })
    .select("id")
    .single();
  if (error) throw new Error(`post: ${error.message}`);
  createdPostIds.push(data.id);
  return data.id;
};
const openPost = await mkPost(company1Id);
const closedPost = await mkPost(company1Id, { status: "closed" });
const hiddenPost = await mkPost(company2Id);

// Students rows (profiles were auto-created by the signup trigger).
const setDistrict = async (client, district) => {
  const { error } = await client
    .from("students")
    .upsert(
      {
        user_id: (await client.auth.getUser()).data.user.id,
        district,
        college: "CET Trivandrum",
        course: "B.Tech CSE",
      },
      { onConflict: "user_id" },
    );
  if (error) throw new Error(`setDistrict: ${error.message}`);
};
await setDistrict(sA, "Thiruvananthapuram");
await setDistrict(sB, "Kozhikode");

// Resumes: A uploads to own folder; B tries to write into A's folder.
await test("student can upload resume into own storage folder", async () => {
  const { error } = await sA.storage
    .from("resumes")
    .upload(`${studentA.id}/resume.pdf`, PDF, {
      contentType: "application/pdf",
      upsert: true,
    });
  assert(!error, `upload failed: ${error?.message}`);
  // Same upsert the app's saveStudentProfile action performs.
  const { data: row, error: upErr } = await sA
    .from("students")
    .upsert(
      {
        user_id: studentA.id,
        resume_path: `${studentA.id}/resume.pdf`,
        resume_name: "resume.pdf",
      },
      { onConflict: "user_id" },
    )
    .select("resume_path")
    .single();
  assert(!upErr, `resume_path save failed: ${upErr?.message}`);
  assert(row?.resume_path === `${studentA.id}/resume.pdf`, "resume_path not saved");
});

await test("student CANNOT write into another student's storage folder", async () => {
  const { error } = await sB.storage
    .from("resumes")
    .upload(`${studentA.id}/evil.pdf`, PDF, {
      contentType: "application/pdf",
      upsert: true,
    });
  assert(error, "upload into someone else's folder unexpectedly succeeded");
});

await test("student CANNOT read another student's resume object", async () => {
  const { error } = await sB.storage
    .from("resumes")
    .download(`${studentA.id}/resume.pdf`);
  assert(error, "cross-user storage read unexpectedly succeeded");
});

// ---------- 1. public visibility ----------
console.log("\n1. Public visibility");
await test("anon sees open posts of approved companies", async () => {
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await anon
    .from("internships")
    .select("id, status, companies!inner(status)")
    .eq("id", openPost);
  assert(data?.length === 1, "open post of approved company not visible");
});

await test("anon does NOT see closed posts", async () => {
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await anon.from("internships").select("id").eq("id", closedPost);
  assert(data?.length === 0, "closed post leaked to anon");
});

await test("anon does NOT see posts of pending companies", async () => {
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await anon.from("internships").select("id").eq("id", hiddenPost);
  assert(data?.length === 0, "pending-company post leaked to anon");
});

await test("anon sees the approved company but NOT the pending one", async () => {
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await anon.from("companies").select("id").in("id", [
    company1Id,
    company2Id,
  ]);
  assert(
    data?.length === 1 && data[0].id === company1Id,
    `expected only approved company, got ${JSON.stringify(data)}`,
  );
});

// ---------- 2. role escalation ----------
console.log("\n2. Role escalation");
await test("student cannot promote self to admin (trigger)", async () => {
  const { error } = await sA
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", studentA.id);
  assert(error, "role update to admin unexpectedly succeeded");
  const { data } = await sA.from("profiles").select("role").eq("id", studentA.id).single();
  assert(data?.role === "student", `role is now ${data?.role}`);
});

await test("student cannot modify someone else's profile", async () => {
  const { data, error } = await sA
    .from("profiles")
    .update({ full_name: "Hacked" })
    .eq("id", studentB.id)
    .select("id");
  assert(error || data?.length === 0, "cross-user profile update succeeded");
});

await test("company cannot self-verify (status locked)", async () => {
  const { error } = await c2
    .from("companies")
    .update({ status: "approved" })
    .eq("id", company2Id);
  assert(error, "company self-approval unexpectedly succeeded");
  const { data } = await c2
    .from("companies")
    .select("status")
    .eq("id", company2Id)
    .single();
  assert(data?.status === "pending", `status is now ${data?.status}`);
});

// ---------- 3. resume access via applications ----------
console.log("\n3. Resume access");
// A applies to company1's open post.
await test("student can apply once", async () => {
  const { error } = await sA.from("applications").insert({
    internship_id: openPost,
    student_user_id: studentA.id,
    resume_path: `${studentA.id}/resume.pdf`,
    resume_name: "resume.pdf",
  });
  assert(!error, `apply failed: ${error?.message}`);
});

await test("duplicate application is rejected by UNIQUE constraint", async () => {
  const { error } = await sA.from("applications").insert({
    internship_id: openPost,
    student_user_id: studentA.id,
    resume_path: `${studentA.id}/resume.pdf`,
    resume_name: "resume.pdf",
  });
  assert(error, "double application unexpectedly succeeded");
});

await test("student B cannot read student A's application", async () => {
  const { data } = await sB.from("applications").select("id").eq("student_user_id", studentA.id);
  assert(data?.length === 0, "cross-user application read succeeded");
});

await test("anon cannot read any application", async () => {
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.from("applications").select("id");
  assert(error || data?.length === 0, "anon read applications");
});

await test("applied-to company can read the applicant's resume row", async () => {
  // Same embed shape the applicants page uses — including profiles,
  // which the company may now read for its own applicants (H1 fix).
  const { data } = await c1
    .from("applications")
    .select("id, resume_path, students(user_id, profiles(full_name))")
    .eq("internship_id", openPost);
  assert(data?.length === 1, `company sees ${data?.length} applications`);
  assert(
    data?.[0]?.students?.profiles?.full_name,
    "applicant name missing from the embed",
  );
});

await test("applied-to company can download the resume object", async () => {
  const { error } = await c1.storage
    .from("resumes")
    .download(`${studentA.id}/resume.pdf`);
  assert(!error, `company resume download failed: ${error?.message}`);
});

await test("non-applied company CANNOT download the resume", async () => {
  const { error } = await c2.storage
    .from("resumes")
    .download(`${studentA.id}/resume.pdf`);
  assert(error, "unrelated company downloaded a resume");
});

await test("student B cannot change student A's application status", async () => {
  const { data: apps } = await c1
    .from("applications")
    .select("id")
    .eq("internship_id", openPost);
  const appId = apps[0].id;
  // RLS either errors or updates zero rows; the status must be unchanged.
  await sB
    .from("applications")
    .update({ status: "selected" })
    .eq("id", appId);
  const { data } = await c1.from("applications").select("status").eq("id", appId).single();
  assert(data?.status === "applied", `status became ${data?.status}`);
});

// ---------- 4. payment CHECK constraints ----------
console.log("\n4. Payment rules");
await test("free post WITH an amount is rejected", async () => {
  const { error } = await c1.from("internships").insert({
    company_id: company1Id,
    title: "Bad Free Post",
    description: "This post tries to attach an amount to a free internship.",
    district: "Ernakulam",
    mode: "remote",
    duration_weeks: 4,
    payment_type: "free",
    amount: 100,
    status: "open",
  });
  assert(error, "free post with amount unexpectedly accepted");
});

await test("stipend post WITHOUT an amount is rejected", async () => {
  const { error } = await c1.from("internships").insert({
    company_id: company1Id,
    title: "Bad Stipend Post",
    description: "This post claims a stipend but declares no amount.",
    district: "Ernakulam",
    mode: "remote",
    duration_weeks: 4,
    payment_type: "stipend",
    amount: null,
    status: "open",
  });
  assert(error, "stipend post without amount unexpectedly accepted");
});

await test("pending company cannot create public posts visible to anon", async () => {
  const postId = await mkPost(company2Id);
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await anon.from("internships").select("id").eq("id", postId);
  assert(data?.length === 0, "pending company post visible to anon");
});

// ---------- 5. resume_path hardening (review F1/F3) ----------
console.log("\n5. resume_path hardening");
await test("resume_path cannot point into another student's folder", async () => {
  const { error } = await sA.from("students").upsert(
    {
      user_id: studentA.id,
      resume_path: `${studentB.id}/resume.pdf`,
    },
    { onConflict: "user_id" },
  );
  assert(error, "cross-user resume_path write unexpectedly succeeded");
  // A's real path must be untouched.
  const { data } = await sA
    .from("students")
    .select("resume_path")
    .eq("user_id", studentA.id)
    .single();
  assert(
    data?.resume_path === `${studentA.id}/resume.pdf`,
    `resume_path became ${data?.resume_path}`,
  );
});

await test("resume_path pointing at a missing file does not unlock apply", async () => {
  // B sets a path inside their OWN folder (CHECK passes) but no such
  // object exists -> has_resume() must fail and block the insert.
  const { error: setErr } = await sB.from("students").upsert(
    { user_id: studentB.id, resume_path: `${studentB.id}/ghost.pdf` },
    { onConflict: "user_id" },
  );
  assert(!setErr, `ghost path set failed: ${setErr?.message}`);
  const { error } = await sB.from("applications").insert({
    internship_id: openPost,
    student_user_id: studentB.id,
    resume_path: `${studentB.id}/ghost.pdf`,
    resume_name: "ghost.pdf",
  });
  assert(error, "application with a nonexistent resume file succeeded");
});

await test("application cannot snapshot a path outside the applicant's folder", async () => {
  const post2 = await mkPost(company1Id);
  const { error } = await sA.from("applications").insert({
    internship_id: post2,
    student_user_id: studentA.id,
    resume_path: `${studentB.id}/resume.pdf`, // anyone else's folder
    resume_name: "resume.pdf",
  });
  assert(error, "application with a foreign resume_path succeeded");
});

await test("storage UPDATE rejects a non-PDF replacement", async () => {
  const { error } = await sA.storage.from("resumes").upload(
    `${studentA.id}/resume.pdf`,
    Buffer.from("<script>alert('xss')</script>"),
    { contentType: "text/html", upsert: true },
  );
  assert(error, "non-PDF replacement of own resume succeeded");
});

await test("re-uploading a valid PDF (upsert) still works", async () => {
  const { error } = await sA.storage.from("resumes").upload(
    `${studentA.id}/resume.pdf`,
    PDF,
    { contentType: "application/pdf", upsert: true },
  );
  assert(!error, `PDF re-upload failed: ${error?.message}`);
});

// ---------- 6. visibility fixes (review H1/H2/F4) ----------
console.log("\n6. Visibility fixes");
await test("applied-to company sees the applicant's name, not others", async () => {
  const { data } = await c1
    .from("profiles")
    .select("id, full_name")
    .eq("id", studentA.id);
  assert(data?.length === 1, "applicant profile invisible to company");
  const { data: other } = await c1
    .from("profiles")
    .select("id")
    .eq("id", studentB.id);
  assert(other?.length === 0, "non-applicant profile leaked to company");
});

await test("applicant keeps reading the post + application after it closes", async () => {
  const { error: closeErr } = await admin
    .from("internships")
    .update({ status: "closed" })
    .eq("id", openPost);
  assert(!closeErr, `close failed: ${closeErr?.message}`);

  // The exact embed the student's applications page renders.
  const { data: mine } = await sA
    .from("applications")
    .select("id, internships(id, status, companies(id, name))")
    .eq("student_user_id", studentA.id)
    .eq("internship_id", openPost);
  assert(mine?.length === 1, "applicant lost their application row");
  assert(mine?.[0]?.internships, "closed post embed came back null (page would crash)");
  assert(mine?.[0]?.internships?.companies, "company embed came back null");

  // Anon still cannot see the closed post.
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: pub } = await anon.from("internships").select("id").eq("id", openPost);
  assert(pub?.length === 0, "closed post leaked to anon");

  // Reopen for the remaining tests.
  await admin.from("internships").update({ status: "open" }).eq("id", openPost);
});

await test("student cannot create a company row (role checked)", async () => {
  const { error } = await sA.from("companies").insert({
    owner_user_id: studentA.id,
    name: "Sneaky Student Co",
    description: "A student account pretending to be a company row.",
    district: "Ernakulam",
    status: "pending",
  });
  assert(error, "student created a company row");
});

// ---------- 6b. expired deadlines (before company1 is rejected) ----------
console.log("\n6b. Expired application deadlines");
await test("an expired post is hidden from the public and cannot be applied to", async () => {
  const expiredPost = await mkPost(company1Id, { apply_by: "2020-01-01" });
  const anon = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: publicRows } = await anon
    .from("internships")
    .select("id")
    .eq("id", expiredPost);
  assert(publicRows?.length === 0, "expired post visible to anon");

  // sB has a resume (ghost.pdf exists? no) — use sA, who has a real file.
  const { error } = await sA.from("applications").insert({
    internship_id: expiredPost,
    student_user_id: studentA.id,
    resume_path: `${studentA.id}/resume.pdf`,
    resume_name: "resume.pdf",
  });
  assert(error, "application to an expired post unexpectedly succeeded");
});

// ---------- 7. rejection revokes access (review F2) ----------
console.log("\n7. Rejected company is locked out");
await test("rejecting a company revokes applicants, rows and resumes", async () => {
  const { error: rejectErr } = await admin
    .from("companies")
    .update({ status: "rejected", rejection_reason: "audit test" })
    .eq("id", company1Id);
  assert(!rejectErr, `reject failed: ${rejectErr?.message}`);

  const { data: apps } = await c1.from("applications").select("id");
  assert(apps?.length === 0, "rejected company still reads applications");

  const { data: students } = await c1.from("students").select("user_id");
  assert(students?.length === 0, "rejected company still reads applicant rows");

  const { data: names } = await c1
    .from("profiles")
    .select("id")
    .eq("id", studentA.id);
  assert(names?.length === 0, "rejected company still reads applicant names");

  const { error: dl } = await c1.storage
    .from("resumes")
    .download(`${studentA.id}/resume.pdf`);
  assert(dl, "rejected company still downloads resumes");

  // The applicant is unaffected: still sees post, company and application.
  const { data: mine } = await sA
    .from("applications")
    .select("id, internships(id, companies(id, name))")
    .eq("student_user_id", studentA.id);
  assert(mine?.length === 1 && mine[0].internships && mine[0].internships.companies,
    "applicant lost sight of their own application");
});

// ---------- 8. OAuth (Google) one-time role claim ----------
console.log("\n8. OAuth role claim");
// Google sends full_name/email but never `role` — replicate exactly the
// metadata shape an OAuth signup arrives with.
const { data: oauthCreated, error: oauthErr } = await admin.auth.admin.createUser({
  email: `oauth-${stamp}@test.local`,
  password: "test-pass-123",
  email_confirm: true,
  user_metadata: { full_name: "OAuth User" },
});
assert(!oauthErr, `createUser(oauth): ${oauthErr?.message}`);
const oauthUser = oauthCreated.user;
const sO = await sessionFor(oauthUser);

await test("OAuth signup lands as an UNCONFIRMED student", async () => {
  const { data, error } = await sO
    .from("profiles")
    .select("role, role_confirmed")
    .eq("id", oauthUser.id)
    .single();
  assert(!error, `read failed: ${error?.message}`);
  assert(data?.role === "student", `role is ${data?.role}`);
  assert(data?.role_confirmed === false, `role_confirmed is ${data?.role_confirmed}`);
});

await test("an unconfirmed user can claim company exactly once", async () => {
  const { data, error } = await sO
    .from("profiles")
    .update({ role: "company" })
    .eq("id", oauthUser.id)
    .eq("role_confirmed", false)
    .select("role, role_confirmed");
  assert(!error, `claim failed: ${error?.message}`);
  assert(data?.length === 1, "no row was updated");
  assert(data[0].role === "company", `role is ${data[0].role}`);
  assert(data[0].role_confirmed === true, "the claim was not consumed");
});

await test("the claim is consumed — the role freezes again", async () => {
  const { error } = await sO
    .from("profiles")
    .update({ role: "student" })
    .eq("id", oauthUser.id);
  assert(error, "a second role change unexpectedly succeeded");
});

await test("the claim still cannot grant admin", async () => {
  const { error } = await sO
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", oauthUser.id);
  assert(error, "role update to admin unexpectedly succeeded");
});

await test("role_confirmed is not client-writable on its own", async () => {
  const { error } = await sO
    .from("profiles")
    .update({ role_confirmed: false })
    .eq("id", oauthUser.id);
  assert(error, "role_confirmed was writable by the user");
});

// Choosing Student leaves `role` unchanged — the claim must still be
// consumed, otherwise /choose-role loops on every later Google login.
const { data: oauthStudentCreated, error: oauthStudentErr } =
  await admin.auth.admin.createUser({
    email: `oauth-student-${stamp}@test.local`,
    password: "test-pass-123",
    email_confirm: true,
    user_metadata: { full_name: "OAuth Student" },
  });
assert(!oauthStudentErr, `createUser(oauth-student): ${oauthStudentErr?.message}`);
const oauthStudent = oauthStudentCreated.user;
const sOS = await sessionFor(oauthStudent);

await test("an unconfirmed user can claim student without changing role", async () => {
  const { data, error } = await sOS
    .from("profiles")
    .update({ role: "student" })
    .eq("id", oauthStudent.id)
    .eq("role_confirmed", false)
    .select("role, role_confirmed");
  assert(!error, `student claim failed: ${error?.message}`);
  assert(data?.length === 1, "no row was updated");
  assert(data[0].role === "student", `role is ${data[0].role}`);
  assert(data[0].role_confirmed === true, "the student claim was not consumed");
});

await test("after claiming student, the role freezes again", async () => {
  const { error } = await sOS
    .from("profiles")
    .update({ role: "company" })
    .eq("id", oauthStudent.id);
  assert(error, "a second role change unexpectedly succeeded");
});

// ---------- 9. advertising ----------
console.log("\n9. Advertising");
// A real admin: service role has no auth.uid(), so the role-freeze
// trigger lets this update through — the same path seed-admin.sql uses.
const adminUser = await mkUser(`admin-${stamp}@test.local`, "student");
await admin
  .from("profiles")
  .update({ role: "admin" })
  .eq("id", adminUser.id);
const adm = await sessionFor(adminUser);

const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const shift = (days) => new Date(today.getTime() + days * 86400000);
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const createdAdIds = [];
const mkAd = async (overrides = {}) => {
  const { data, error } = await admin
    .from("ads")
    .insert({
      sponsor_name: `Sponsor ${stamp}`,
      image_path: `${stamp}.png`,
      text: "Weekend batches with placement support for Kerala students.",
      link_type: "website",
      link: "https://example.com",
      placement: "home_banner",
      starts_on: iso(shift(-1)),
      ends_on: iso(shift(30)),
      active: true,
      ...overrides,
    })
    .select("id")
    .single();
  if (error) throw new Error(`ad: ${error.message}`);
  createdAdIds.push(data.id);
  return data.id;
};

const anonAds = createClient(URL_, ANON, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const liveAd = await mkAd();
const pausedAd = await mkAd({ active: false });
const futureAd = await mkAd({ starts_on: iso(shift(7)), ends_on: iso(shift(40)) });
const pastAd = await mkAd({ starts_on: iso(shift(-60)), ends_on: iso(shift(-30)) });
const searchAd = await mkAd({ placement: "search_banner" });

await test("anon sees a currently running ad", async () => {
  const { data } = await anonAds.from("ads").select("id").eq("id", liveAd);
  assert(data?.length === 1, "live ad invisible to anon");
});

await test("anon does NOT see a paused ad", async () => {
  const { data } = await anonAds.from("ads").select("id").eq("id", pausedAd);
  assert(data?.length === 0, "paused ad leaked to anon");
});

await test("anon does NOT see an ad whose flight has not started", async () => {
  const { data } = await anonAds.from("ads").select("id").eq("id", futureAd);
  assert(data?.length === 0, "not-yet-started ad leaked to anon");
});

await test("anon does NOT see an ad whose flight has ended", async () => {
  const { data } = await anonAds.from("ads").select("id").eq("id", pastAd);
  assert(data?.length === 0, "expired ad leaked to anon");
});

await test("a student cannot create an ad", async () => {
  const { error } = await sA.from("ads").insert({
    sponsor_name: "Sneaky Student Ad",
    image_path: "evil.png",
    text: "My own ad, posted without permission.",
    link_type: "website",
    link: "https://evil.example",
    placement: "home_banner",
    starts_on: iso(shift(-1)),
    ends_on: iso(shift(10)),
    active: true,
  });
  assert(error, "student created an ad");
});

await test("a student cannot edit someone else's ad", async () => {
  const { data, error } = await sA
    .from("ads")
    .update({ text: "Hijacked copy" })
    .eq("id", liveAd)
    .select("id");
  assert(error || data?.length === 0, "student edited an ad");
  const { data: row } = await admin.from("ads").select("text").eq("id", liveAd).single();
  assert(row?.text !== "Hijacked copy", "ad text was changed by a student");
});

await test("a student cannot pause or delete an ad", async () => {
  const { error: pauseErr } = await sA
    .from("ads")
    .update({ active: false })
    .eq("id", liveAd);
  assert(pauseErr, "student paused an ad");
  const { error: delErr } = await sA.from("ads").delete().eq("id", liveAd);
  assert(delErr, "student deleted an ad");
});

await test("a student cannot read ad_events", async () => {
  const { data, error } = await sA.from("ad_events").select("id");
  assert(error || data?.length === 0, "student read ad events");
});

await test("a student cannot write ad_events directly", async () => {
  const { error } = await sA.from("ad_events").insert({
    ad_id: liveAd,
    kind: "click",
    visitor_hash: "some-visitor",
  });
  assert(error, "student inserted an ad event");
});

await test("anon cannot write ad_events directly either", async () => {
  const { error } = await anonAds.from("ad_events").insert({
    ad_id: liveAd,
    kind: "view",
    visitor_hash: "some-visitor",
  });
  assert(error, "anon inserted an ad event");
});

await test("anon cannot read ad_events (counts are admin-only)", async () => {
  const { data, error } = await anonAds.from("ad_events").select("id");
  assert(error || data?.length === 0, "anon read ad events");
});

await test("record_ad_event records a view once and then de-dupes", async () => {
  const visitor = "visitor-abc";
  const first = await anonAds.rpc("record_ad_event", {
    p_ad_id: liveAd,
    p_kind: "view",
    p_visitor: visitor,
  });
  assert(!first.error, `first record failed: ${first.error?.message}`);
  assert(first.data === true, "first view was not recorded");

  const second = await anonAds.rpc("record_ad_event", {
    p_ad_id: liveAd,
    p_kind: "view",
    p_visitor: visitor,
  });
  assert(second.data === false, "repeat view inside the window was counted");

  const otherKind = await anonAds.rpc("record_ad_event", {
    p_ad_id: liveAd,
    p_kind: "click",
    p_visitor: visitor,
  });
  assert(otherKind.data === true, "a click is a different window and must count");
});

await test("record_ad_event refuses an unknown kind", async () => {
  const { data } = await anonAds.rpc("record_ad_event", {
    p_ad_id: liveAd,
    p_kind: "purchase",
    p_visitor: "visitor-abc",
  });
  assert(data === false, "an unknown event kind was accepted");
});

await test("record_ad_event refuses an ad that is not running", async () => {
  const { data } = await anonAds.rpc("record_ad_event", {
    p_ad_id: pausedAd,
    p_kind: "view",
    p_visitor: "visitor-abc",
  });
  assert(data === false, "a paused ad accepted an event");
});

await test("ad_stats returns totals to an admin and nothing to anon", async () => {
  const { data: forAdmin } = await adm.rpc("ad_stats");
  const mine = (forAdmin ?? []).find((r) => r.ad_id === liveAd);
  assert(mine && mine.views >= 1, `admin saw no stats: ${JSON.stringify(forAdmin)}`);
  assert(mine.clicks >= 1, "click was not counted");

  const { data: forAnon, error } = await anonAds.rpc("ad_stats");
  assert(error || (forAnon ?? []).length === 0, "anon read ad stats");
});

await test("only an admin can upload an ad creative", async () => {
  const path = `${stamp}.png`;
  const { error: studentErr } = await sA.storage
    .from("ads")
    .upload(path, PNG, { contentType: "image/png", upsert: true });
  assert(studentErr, "student uploaded to the ads bucket");

  const { error: adminErr } = await adm.storage
    .from("ads")
    .upload(path, PNG, { contentType: "image/png", upsert: true });
  assert(!adminErr, `admin upload failed: ${adminErr?.message}`);
});

await test("the ads bucket rejects a non-image even for an admin", async () => {
  const { error } = await adm.storage
    .from("ads")
    .upload(`${stamp}.pdf`, Buffer.from("%PDF-1.4"), {
      contentType: "application/pdf",
      upsert: true,
    });
  assert(error, "a PDF was accepted into the ads bucket");
});

await test("anon can read an ad creative (public bucket)", async () => {
  const { error } = await anonAds.storage
    .from("ads")
    .download(`${stamp}.png`);
  assert(!error, `anon could not download the creative: ${error?.message}`);
});

await test("an admin can edit and delete an ad", async () => {
  const { data: edited, error: editErr } = await adm
    .from("ads")
    .update({ text: "Updated by the admin." })
    .eq("id", liveAd)
    .select("id");
  assert(!editErr && edited?.length === 1, `admin edit failed: ${editErr?.message}`);

  const { error: delErr } = await adm.from("ads").delete().eq("id", searchAd);
  assert(!delErr, `admin delete failed: ${delErr?.message}`);
});

await test("an admin sees paused and expired ads (so they can manage them)", async () => {
  const { data } = await adm
    .from("ads")
    .select("id")
    .in("id", [pausedAd, futureAd, pastAd]);
  assert(data?.length === 3, `admin sees ${data?.length} of 3 non-live ads`);
});

// ---------- cleanup ----------
// Leave the local DB as we found it so smoke / manual browsing stay stable.
await admin.from("internships").delete().in("id", createdPostIds);
// ad_events cascade with the row; the creative objects do not.
await admin.from("ads").delete().in("id", createdAdIds);
await admin.storage.from("ads").remove([`${stamp}.png`, `${stamp}.pdf`]);

// ---------- summary ----------
console.log(`\n${passed} passed, ${failures.length} failed\n`);
if (failures.length > 0) process.exit(1);
