/**
 * Production lockout gates. Boots an isolated `next start` server without
 * ENABLE_DEMO_AUTH / CRON_SECRET and checks the real HTTP responses.
 *
 *   npm run build
 *   node --test tests/security.test.mjs
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const PORT = Number(process.env.LOCKOUT_PORT ?? 3100);
const BASE = `http://127.0.0.1:${PORT}`;
let child;

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("lockout test server did not start");
}

before(async () => {
  const env = {
    ...process.env,
    PORT: String(PORT),
    NODE_ENV: "production",
    ENABLE_DEMO_AUTH: "false",
    HAYAT_DEMO: "off",
    CRON_SECRET: "",
    ADMIN_PHONE: "",
  };
  delete env.CRON_SECRET;
  const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
  child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], { env, stdio: "ignore" });
  await waitForServer();
}, { timeout: 60_000 });

after(() => {
  child?.kill();
});

test("demo auth is locked out in production", async () => {
  const res = await fetch(`${BASE}/api/auth/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ persona: "admin" }),
  });
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { error: "forbidden" });
});

test("passwordless auth works in production with no SMS provider", async () => {
  const phone = `05${String(Math.floor(10_000_000 + Math.random() * 90_000_000))}`;
  const dob = "1995-03-04";
  const signUp = (body) =>
    fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const account = { phone, firstName: "Test", lastName: "User", dateOfBirth: dob, wilayaId: 31, consent: true };

  const created = await signUp(account);
  assert.equal(created.status, 200, await created.clone().text().catch(() => ""));
  assert.equal((await created.json()).onboarded, true);

  const dupe = await signUp(account);
  assert.equal(dupe.status, 409);
  assert.deepEqual(await dupe.json(), { error: "phone_taken" });

  const signIn = (dateOfBirth) =>
    fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, dateOfBirth }),
    });
  const wrong = await signIn("1995-03-05");
  assert.equal(wrong.status, 401);
  assert.deepEqual(await wrong.json(), { error: "dob_wrong" });

  const back = await signIn(dob);
  assert.equal(back.status, 200);
  assert.equal((await back.json()).onboarded, true);

  const login = await fetch(`${BASE}/fr/login`);
  assert.equal(login.status, 200);
  const html = await login.text();
  assert.match(html, /date de naissance/i);
  assert.doesNotMatch(html, /SMS|six chiffres|6 chiffres/i);
});

test("cron sweep requires CRON_SECRET in production", async () => {
  const res = await fetch(`${BASE}/api/cron/sweep`);
  assert.equal(res.status, 403);
});

test("public pages, manifest and story cards work in production mode", async () => {
  const page = await fetch(`${BASE}/fr`);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.doesNotMatch(html, /Version de démonstration/);
  assert.match(html, /Soyez l'espoir dont quelqu'un a besoin/);

  const manifest = await (await fetch(`${BASE}/fr/manifest.webmanifest`)).json();
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#C93756");
  assert.equal(manifest.icons.length, 3);

  const story = await fetch(`${BASE}/api/story/site/home?l=ar&format=og`);
  assert.equal(story.status, 200);
  assert.equal(story.headers.get("content-type"), "image/png");
  assert.ok((await story.arrayBuffer()).byteLength > 1000);
});
