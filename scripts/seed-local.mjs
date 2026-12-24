/* One-off: create the seed accounts on the LOCAL stack. */
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const raw = execSync("npx --yes supabase@latest status --output json", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
const status = JSON.parse(raw.slice(raw.indexOf("{")));
const admin = createClient(status.API_URL, status.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const accounts = [
  { email: "demo@company.com", role: "company" },
  { email: "admin@kerala.test", role: "student" }, // promoted by seed-admin.sql
  { email: "student@kerala.test", role: "student" },
];

const { data: existing } = await admin.auth.admin.listUsers({ perPage: 200 });
for (const acct of accounts) {
  if (existing.users.some((u) => u.email === acct.email)) {
    console.log(`exists: ${acct.email}`);
    continue;
  }
  const { error } = await admin.auth.admin.createUser({
    email: acct.email,
    password: "test-pass-123",
    email_confirm: true,
    user_metadata: { role: acct.role },
  });
  console.log(error ? `FAIL ${acct.email}: ${error.message}` : `created: ${acct.email}`);
}
