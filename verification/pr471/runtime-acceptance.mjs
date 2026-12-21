import { chromium } from "playwright";
import pg from "pg";
import assert from "node:assert/strict";

const base = process.env.BASE_URL;
const second = process.env.SECOND_INSTANCE_URL;
const pool = new pg.Pool({ connectionString: process.env.TEST_DB_URL });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const password = "PR471-CI-Only!Pass2026";
const username = "pr471admin";
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; console.log("PASS:", message); };

try {
  const health1 = await (await fetch(base + "/actuator/health")).json();
  const health2 = await (await fetch(second + "/actuator/health")).json();
  check(health1.status === "UP" && health2.status === "UP", "both Spring Boot instances are healthy");

  await page.goto(base + "/login.html", { waitUntil: "domcontentloaded" });
  const setupStatus = await page.request.get(base + "/api/v1/setup/status");
  assert.equal(setupStatus.status(), 200);
  assert.equal((await setupStatus.json()).setupStatus, "NOT_CONFIGURED");

  const csrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(csrfResponse.status(), 200);
  const csrf = await csrfResponse.json();
  const cookies = await page.context().cookies();
  const xsrf = cookies.find(c => c.name === "XSRF-TOKEN");
  check(Boolean(xsrf && csrf.token), "anonymous CSRF token issued to browser");

  const setupPayload = {
    businessName: "PR471 Runtime Pharmacy",
    businessPhone: "9876543210",
    businessEmail: "business@pr471.invalid",
    branchName: "Main Branch",
    branchPhone: "9876543211",
    branchEmail: "branch@pr471.invalid",
    username,
    adminEmail: "admin@pr471.invalid",
    firstName: "PR471",
    lastName: "Administrator",
    adminPhone: "9876543212",
    password
  };
  const setup = await page.request.post(base + "/api/v1/setup/first-admin", {
    data: setupPayload,
    headers: { [csrf.headerName]: csrf.token }
  });
  assert.equal(setup.status(), 200, "first-run bootstrap must succeed");
  const setupData = await setup.json();
  check(setupData.configured === true, "first-run setup creates business, branch and initial administrator");

  const freshCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const freshCsrf = await freshCsrfResponse.json();
  const login = await page.request.post(base + "/api/v1/auth/login", {
    data: { username, password, loginIdentifierType: "EMPLOYEE_ID" },
    headers: { [freshCsrf.headerName]: freshCsrf.token }
  });
  assert.equal(login.status(), 200, "administrator login must succeed");
  const loginData = await login.json();
  check(loginData.authenticated === true && loginData.activeBranch?.id === setupData.branchId,
    "authenticated administrator receives the expected active branch");

  const sessionCookies = (await page.context().cookies()).filter(c => ["JSESSIONID", "XSRF-TOKEN"].includes(c.name));
  const sessionCookie = sessionCookies.find(c => c.name === "JSESSIONID");
  check(Boolean(sessionCookie), "authenticated session cookie established");
  // Spring Session URL-safe Base64-encodes the session identifier in JSESSIONID.
  const persistedSessionId = Buffer.from(sessionCookie.value, "base64url").toString("utf8");
  const sessionProbe = await pool.query(
    "SELECT primary_id, session_id, principal_name, expiry_time FROM spring_session WHERE session_id=$1",
    [persistedSessionId]
  );
  check(sessionProbe.rowCount === 1, "authenticated session is persisted in the shared PostgreSQL session store");
  console.log("SESSION DIAGNOSTIC:", JSON.stringify({
    cookieName: sessionCookie.name,
    cookieSecure: sessionCookie.secure,
    cookieSameSite: sessionCookie.sameSite,
    persistedSessionRows: sessionProbe.rowCount,
    persistedPrincipal: sessionProbe.rows[0]?.principal_name ?? null,
    sessionExpiry: sessionProbe.rows[0]?.expiry_time ?? null
  }));
  const secondMe = await fetch(second + "/api/v1/auth/me", {
    headers: { Cookie: "JSESSIONID=" + sessionCookie.value }
  });
  const secondMeBody = await secondMe.text();
  console.log("SECOND INSTANCE SESSION RESPONSE:", JSON.stringify({
    status: secondMe.status,
    body: secondMeBody.slice(0, 1000)
  }));
  check(secondMe.status === 200, "second Spring Boot instance restores authenticated session");
  const secondIdentity = JSON.parse(secondMeBody);
  check(secondIdentity.username === username && Number(secondIdentity.activeBranchId) === Number(setupData.branchId),
    "second instance restores same user and active branch context");

  const me = await page.request.get(base + "/api/v1/auth/me");
  assert.equal(me.status(), 200);
  check((await me.json()).username === username, "browser-authenticated /auth/me returns expected identity");

  const loyaltyUrl = base + "/api/v1/pharmacy/business-admin/loyalty-settings";
  const initialLoyaltyResponse = await page.request.get(loyaltyUrl);
  assert.equal(initialLoyaltyResponse.status(), 200, "loyalty settings API is authorized for business profile administrators");
  const initialLoyalty = await initialLoyaltyResponse.json();
  check(initialLoyalty.enabled === false
    && initialLoyalty.earning_points_per_currency == null
    && initialLoyalty.redemption_value_per_point == null
    && initialLoyalty.maximum_redemption_percent == null,
    "new business loyalty remains disabled with no assumed rates");

  const loyaltyCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(loyaltyCsrfResponse.status(), 200);
  const loyaltyCsrf = await loyaltyCsrfResponse.json();
  const loyaltySave = await page.request.put(loyaltyUrl, {
    data: {
      enabled: true,
      earningPointsPerCurrency: "2.5",
      redemptionValuePerPoint: "0.10",
      maximumRedemptionPercent: "25"
    },
    headers: { [loyaltyCsrf.headerName]: loyaltyCsrf.token }
  });
  assert.equal(loyaltySave.status(), 200, "valid loyalty rates can be saved with CSRF protection");
  const savedLoyalty = await loyaltySave.json();
  check(savedLoyalty.enabled === true
    && Number(savedLoyalty.earning_points_per_currency) === 2.5
    && Number(savedLoyalty.redemption_value_per_point) === 0.1
    && Number(savedLoyalty.maximum_redemption_percent) === 25,
    "business loyalty rates persist and are returned by the API");

  const incompleteCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  const incompleteCsrf = await incompleteCsrfResponse.json();
  const incompleteLoyalty = await page.request.put(loyaltyUrl, {
    data: { enabled: true, earningPointsPerCurrency: null, redemptionValuePerPoint: "0.10", maximumRedemptionPercent: "25" },
    headers: { [incompleteCsrf.headerName]: incompleteCsrf.token }
  });
  check(incompleteLoyalty.status() === 400, "loyalty cannot be enabled with a missing earning rate");

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  // The router is defined before its asynchronous effective-access request completes.
  // Wait for the authenticated access profile before navigating, otherwise requireRoute
  // correctly rejects the route while EFFECTIVE_ACCESS is still undefined.
  await page.waitForFunction(() => typeof window.go === "function"
    && window.EFFECTIVE_ACCESS?.username === "pr471admin", { timeout: 30000 });
  check(await page.evaluate(() => window.DLMLoyaltySettings && typeof window.DLMLoyaltySettings.open === "function"),
    "loyalty settings page module is loaded in the application shell");
  check(await page.evaluate(() => window.DLMApplicationRouter.canView("BUSINESS_PROFILE")),
    "administrator has business profile page access before loyalty navigation");
  await page.evaluate(() => window.go("loyaltySettings"));
  await page.getByRole("heading", { name: "Loyalty Programme Settings" }).waitFor();
  check(await page.locator("#loyalty-earningPointsPerCurrency").inputValue() === "2.5",
    "Administration loyalty settings page renders persisted business rates");

  const dbLoyalty = await pool.query(
    "SELECT enabled,earning_points_per_currency,redemption_value_per_point,maximum_redemption_percent FROM pharmacy_loyalty_settings WHERE business_id=$1",
    [setupData.businessId]
  );
  check(dbLoyalty.rowCount === 1 && dbLoyalty.rows[0].enabled === true
    && Number(dbLoyalty.rows[0].earning_points_per_currency) === 2.5
    && Number(dbLoyalty.rows[0].redemption_value_per_point) === 0.1
    && Number(dbLoyalty.rows[0].maximum_redemption_percent) === 25,
    "loyalty configuration is persisted in the business-scoped PostgreSQL row");

  const dbSetup = await pool.query("SELECT setup_status FROM platform_setup_state WHERE singleton_id=1");
  check(dbSetup.rows[0]?.setup_status === "CONFIGURED", "setup state persisted in PostgreSQL");
  const dbBusiness = await pool.query("SELECT id FROM businesses WHERE id=$1", [setupData.businessId]);
  check(dbBusiness.rowCount === 1, "business row persisted");
  const dbBranch = await pool.query("SELECT id,business_id FROM branches WHERE id=$1", [setupData.branchId]);
  check(dbBranch.rowCount === 1 && Number(dbBranch.rows[0].business_id) === Number(setupData.businessId),
    "branch persisted under the created business");
  const dbAdmin = await pool.query("SELECT id,business_id FROM app_users WHERE username=$1", [username]);
  check(dbAdmin.rowCount === 1 && Number(dbAdmin.rows[0].business_id) === Number(setupData.businessId),
    "administrator persisted under the created business");
  const dbAccess = await pool.query("SELECT branch_id FROM user_branch_access WHERE user_id=$1", [dbAdmin.rows[0].id]);
  check(dbAccess.rowCount === 1 && Number(dbAccess.rows[0].branch_id) === Number(setupData.branchId),
    "administrator branch access persisted");

  // Login deliberately clears the anonymous CSRF token. Obtain a new token
  // before testing the one-time setup guard so this assertion reaches the API.
  const replayCsrfResponse = await page.request.get(base + "/api/v1/auth/csrf");
  assert.equal(replayCsrfResponse.status(), 200, "authenticated CSRF token refresh must succeed");
  const replayCsrf = await replayCsrfResponse.json();
  const replay = await page.request.post(base + "/api/v1/setup/first-admin", {
    data: setupPayload,
    headers: { [replayCsrf.headerName]: replayCsrf.token }
  });
  const replayBody = await replay.text();
  check(replay.status() === 409,
    "one-time setup rejects replay without creating another administrator (HTTP " + replay.status() + ": " + replayBody.slice(0, 300) + ")");

  const logs = await pool.query("SELECT COUNT(*)::int AS count FROM audit_events WHERE action='FIRST_SUPER_ADMIN_CREATED'");
  check(logs.rows[0].count === 1, "one bootstrap audit event persisted");
  console.log(`PR471 runtime acceptance passed: ${checks} assertions.`);
} finally {
  await browser.close();
  await pool.end();
}
