import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client } from 'pg';

const base = process.env.BASE_URL || 'https://localhost';
const mailpit = process.env.MAILPIT_URL || 'http://127.0.0.1:8025';
const password = 'TestOnly!Passw0rd-460';
const newPassword = 'ResetOnly!Passw0rd-461';
const email = 'pr460-admin@example.invalid';
const edgeRateLimitInterval = 6100;
const username = 'pr460-admin';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
const context = await browser.newContext({ ignoreHTTPSErrors: true });
const page = await context.newPage();
const failures = [];
const secondarySessionStatus = async browserPage => browserPage.evaluate(async () => {
  const response = await fetch('/__node2/api/v1/auth/me', { credentials: 'same-origin' });
  return response.status;
});
const check = (name, fn) => fn().catch(error => { failures.push({ name, error: error.message }); throw error; });

try {
  // Bootstrap only the isolated CI database through the same one-time setup API.
  const setup = await context.request.get(`${base}/api/v1/setup/status`);
  assert.equal(setup.status(), 200);
  assert.equal((await setup.json()).configured, false);
  const csrf = await context.request.get(`${base}/api/v1/auth/csrf`);
  assert.equal(csrf.status(), 200);
  const csrfBody = await csrf.json();
  const bootstrap = await context.request.post(`${base}/api/v1/setup/first-admin`, {
    headers: { [csrfBody.headerName]: csrfBody.token },
    data: {
      businessName: 'PR460 Test Pharmacy', businessPhone: '+910000000001',
      businessEmail: 'business@example.invalid', branchName: 'CI Main Branch',
      branchPhone: '+910000000002', branchEmail: 'branch@example.invalid',
      username, adminEmail: email, firstName: 'CI', lastName: 'Admin',
      adminPhone: '+910000000003', password
    }
  });
  assert.equal(bootstrap.status(), 200, await bootstrap.text());
  assert.equal((await (await context.request.get(`${base}/api/v1/setup/status`)).json()).configured, true);

  // Obtain an anonymous session and verify CSRF cookie issuance before login.
  await page.goto(`${base}/login.html`);
  await page.evaluate(() => fetch('/api/v1/auth/csrf', { credentials: 'same-origin' }));
  const before = await context.cookies(base);
  const beforeSession = before.find(c => c.name === 'JSESSIONID');
  assert.ok(beforeSession?.value, 'pre-authentication request must establish an anonymous JSESSIONID');
  const anonymousSessionId = beforeSession.value;

  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(password);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForURL('**/index.html', { timeout: 15000 });
  const after = await context.cookies(base);
  const sessionCookie = after.find(c => c.name === 'JSESSIONID');
  assert.ok(sessionCookie, 'authenticated JSESSIONID should exist');
  assert.notEqual(sessionCookie.value, anonymousSessionId, 'session id must rotate on login; this assertion is mandatory, never skipped');
  assert.equal(sessionCookie.sameSite, 'Strict', 'production session cookie must use SameSite=Strict');
  assert.equal(sessionCookie.secure, true, 'production session cookie must be Secure');
  assert.equal(sessionCookie.httpOnly, true, 'production session cookie must be HttpOnly');
  assert.match((await page.locator('body').innerText()).toLowerCase(), /dashboard|inventory|pharmacy|welcome/);

  const me = await page.evaluate(async () => {
    const r = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.username, username);
  await page.evaluate(() => fetch('/api/v1/auth/csrf', { credentials: 'same-origin' }));
  const authenticatedCookies = await context.cookies(base);
  const csrfCookie = authenticatedCookies.find(c => c.name === 'XSRF-TOKEN');
  assert.ok(csrfCookie, 'CSRF cookie should be issued for authenticated browser requests');
  const csrfRejected = await context.request.post(`${base}/api/v1/auth/logout`);
  assert.equal(csrfRejected.status(), 403, 'state-changing request without CSRF token must be rejected');
  const dashboard = await page.evaluate(async () => {
    const r = await fetch('/api/v1/pharmacy/dashboard/summary', { credentials: 'same-origin' });
    return { status: r.status, body: await r.json() };
  });
  assert.equal(dashboard.status, 200, 'dashboard summary API must load after login');
  assert.ok(['medicineCount','supplierCount','customerCount'].every(k => k in dashboard.body), 'dashboard summary should include its expected counters');
  await page.locator('#nav').waitFor({ state: 'visible' });
  assert.ok((await page.locator('#userName').innerText()).trim().length > 0,
    'authenticated application shell must display the signed-in account');
  const accessProfile = await page.evaluate(async () => {
    const r = await fetch('/api/v1/security/effective-access', { credentials: 'same-origin' });
    return { status: r.status, body: await r.text() };
  });
  assert.equal(accessProfile.status, 200, `authenticated user access profile must load; response: ${accessProfile.body}`);
  assert.equal(JSON.parse(accessProfile.body).username, username);
  const unauthenticatedOtherContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const unauthMe = await unauthenticatedOtherContext.request.get(`${base}/api/v1/auth/me`);
  assert.equal(unauthMe.status(), 401);
  await unauthenticatedOtherContext.close();

  // The UI's real forgot-password flow triggers delivery to Mailpit.
  await page.evaluate(() => fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' }));
  await page.goto(`${base}/login.html`);
  await page.locator('#forgotPassword').click();
  await page.waitForURL('**/forgot-password.html', { timeout: 10000 });
  const forgotApiResponses = [];
  const captureForgotResponse = async response => {
    if (!response.url().includes('/api/v1/auth/forgot-password')) return;
    let body = '';
    try { body = (await response.text()).slice(0, 500); } catch (_) {}
    forgotApiResponses.push({ status: response.status(), body });
  };
  page.on('response', captureForgotResponse);
  await page.locator('#forgotEmail').fill(email);
  await page.locator('#forgotSubmit').click();
  await page.locator('#forgotFeedback.is-visible').waitFor({ state: 'visible', timeout: 10000 });
  const forgotFeedback = await page.locator('#forgotFeedback').innerText();
  assert.match(forgotFeedback, /if the email address is associated with an active account/i,
    `forgot-password UI did not confirm acceptance; feedback=${forgotFeedback}; API=${JSON.stringify(forgotApiResponses)}`);
  page.off('response', captureForgotResponse);

  let message = null;
  for (let i = 0; i < 30; i++) {
    const listResponse = await fetch(`${mailpit}/api/v1/messages`);
    assert.equal(listResponse.status, 200);
    const list = await listResponse.json();
    const messages = list.messages || list.Messages || [];
    const candidate = messages.find(m => JSON.stringify(m).toLowerCase().includes(email));
    if (candidate) {
      const id = candidate.ID || candidate.Id || candidate.id;
      const detail = await (await fetch(`${mailpit}/api/v1/message/${id}`)).json();
      const textResponse = await fetch(`${mailpit}/view/${id}.txt`);
      message = textResponse.ok ? await textResponse.text() : String(detail.Text || detail.HTML || '');
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(message, 'password reset email should arrive in Mailpit');
  const expiredToken = message.match(/[A-Za-z0-9_-]{43}/)?.[0];
  assert.ok(expiredToken, 'email must contain the one-time 32-byte reset token');

  // Force this synthetic CI token into the past in the isolated test database.
  // This verifies expiry logic deterministically without waiting 30 minutes.
  const expiryDb = new Client({ connectionString: process.env.TEST_DB_URL });
  await expiryDb.connect();
  const expiredHash = createHash('sha256').update(expiredToken).digest('hex');
  const expiryUpdate = await expiryDb.query(
    "UPDATE app_password_reset_tokens SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute' WHERE token_hash = $1 AND used_at IS NULL",
    [expiredHash]
  );
  await expiryDb.end();
  assert.equal(expiryUpdate.rowCount, 1, 'the reset token must be present before expiry is simulated');
  // Run this negative-path assertion against the second app instance. The
  // production rate limiter is intentionally per instance, and this keeps the
  // expiry assertion independent of attempts made against node 1 earlier in
  // the browser flow without weakening or bypassing the production filter.
  const expiryCsrfResponse = await context.request.get(`${base}/__node2/api/v1/auth/csrf`);
  assert.equal(expiryCsrfResponse.status(), 200);
  const expiryCsrf = await expiryCsrfResponse.json();
  const expiredReset = await context.request.post(`${base}/__node2/api/v1/auth/reset-password`, {
    headers: { [expiryCsrf.headerName]: expiryCsrf.token },
    data: { token: expiredToken, newPassword: 'Expired!Password-462' }
  });
  assert.equal(expiredReset.status(), 400, 'expired reset token must be rejected');

  // Request a fresh token after the expiry assertion; the service invalidates
  // prior unused tokens whenever a new reset is requested.
  await page.goto(`${base}/login.html`);
  await page.locator('#forgotPassword').click();
  await page.waitForURL('**/forgot-password.html', { timeout: 10000 });
  const forgotApiResponses2 = [];
  const captureForgotResponse2 = async response => {
    if (!response.url().includes('/api/v1/auth/forgot-password')) return;
    let body = '';
    try { body = (await response.text()).slice(0, 500); } catch (_) {}
    forgotApiResponses2.push({ status: response.status(), body });
  };
  page.on('response', captureForgotResponse2);
  await page.locator('#forgotEmail').fill(email);
  await page.locator('#forgotSubmit').click();
  await page.locator('#forgotFeedback.is-visible').waitFor({ state: 'visible', timeout: 10000 });
  const forgotFeedback2 = await page.locator('#forgotFeedback').innerText();
  assert.match(forgotFeedback2, /if the email address is associated with an active account/i,
    `forgot-password UI did not confirm acceptance; feedback=${forgotFeedback2}; API=${JSON.stringify(forgotApiResponses2)}`);
  page.off('response', captureForgotResponse2);
  let replacementToken = null;
  for (let i = 0; i < 30 && !replacementToken; i++) {
    const listResponse = await fetch(`${mailpit}/api/v1/messages`);
    assert.equal(listResponse.status, 200);
    const list = await listResponse.json();
    for (const candidate of (list.messages || list.Messages || [])) {
      const id = candidate.ID || candidate.Id || candidate.id;
      const textResponse = await fetch(`${mailpit}/view/${id}.txt`);
      if (!textResponse.ok) continue;
      const candidateText = await textResponse.text();
      const candidateToken = candidateText.match(/[A-Za-z0-9_-]{43}/)?.[0];
      if (candidateToken && candidateToken !== expiredToken) {
        replacementToken = candidateToken;
        break;
      }
    }
    if (!replacementToken) await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(replacementToken, 'a fresh reset email must arrive after the expired-token check');

  // Keep a second authenticated session alive while the password is reset.
  // The reset must revoke that independent session, not merely the browser doing the reset.
  const secondContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const secondPage = await secondContext.newPage();
  await secondPage.goto(`${base}/login.html`);
  await secondPage.locator('#username').fill(username);
  await secondPage.locator('#pwd').fill(password);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await secondPage.locator('#loginForm button[type="submit"]').click();
  await secondPage.waitForURL('**/index.html', { timeout: 15000 });
  const secondSessionBeforeReset = await secondPage.evaluate(async () => {
    const r = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
    return r.status;
  });
  assert.equal(secondSessionBeforeReset, 200, 'second independent session must be authenticated before reset');
  assert.equal(await secondarySessionStatus(secondPage), 200,
    'the same authenticated session must resolve on the second application instance through shared JDBC storage');

  // Use a clean browser context for the public reset page. This prevents prior
  // authenticated-app navigation/state from masking a static-resource routing defect.
  const resetContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const resetPage = await resetContext.newPage();
  const resetPageResponse = await resetPage.goto(`${base}/reset-password.html`);
  assert.equal(resetPageResponse?.status(), 200, `reset page must load; url=${resetPage.url()}`);
  const resetContentType = resetPageResponse.headers()['content-type'] || '';
  console.log('Reset page response content-type:', resetContentType);
  assert.match(resetContentType, /text\/html/i, 'reset page must be served as HTML, not plain text');
  const resetHtml = await resetPageResponse.text();
  assert.ok(resetHtml.includes('id="resetPasswordForm"'), `reset page response must contain the reset form; title=${await resetPage.title()}; url=${resetPage.url()}; body=${(await resetPage.locator('body').innerText()).slice(0,500)}`);
  assert.ok(resetHtml.includes('name="token"'), 'reset page response must include the named token input');
  console.log('Reset page metadata:', JSON.stringify({
    url: resetPage.url(), title: await resetPage.title(),
    contentDisposition: resetPageResponse.headers()['content-disposition'] || null,
    bodyText: (await resetPage.locator('body').innerText()).slice(0, 500)
  }));
  const resetTokenInput = resetPage.locator('#resetPasswordForm input[name="token"]');
  await resetTokenInput.waitFor({ state: 'attached', timeout: 10000 });
  console.log('Reset token input count:', await resetTokenInput.count(), 'visible:', await resetTokenInput.isVisible());
  await resetTokenInput.fill(replacementToken);
  await resetPage.locator('[name="newPassword"]').fill(newPassword);
  await resetPage.locator('[name="confirmPassword"]').fill(newPassword);
  await new Promise(resolve => setTimeout(resolve, 12100));
  await resetPage.locator('#resetBtn').click();
  await resetPage.getByText(/password reset successfully/i).waitFor({ timeout: 10000 });
  await resetContext.close();
  const secondSessionAfterReset = await secondPage.evaluate(async () => {
    const r = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
    return r.status;
  });
  assert.equal(await secondarySessionStatus(secondPage), 401,
    'password reset must revoke the shared session when checked on a different application instance');
  assert.equal(secondSessionAfterReset, 401, 'password reset must revoke all existing authenticated sessions');
  await secondContext.close();

  // A token must be single-use.
  await new Promise(resolve => setTimeout(resolve, 12100));
  const reuse = await page.evaluate(async token => {
    const r = await fetch('/api/v1/auth/reset-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: 'Another!Password-462' })
    });
    return r.status;
  }, replacementToken);
  assert.equal(reuse, 400, 'used reset token must be rejected');

  // New password works, old password does not.
  await page.goto(`${base}/login.html`);
  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(password);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('#loginError').waitFor({ state: 'visible' });
  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(newPassword);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForURL('**/index.html', { timeout: 15000 });

  // Password change must revoke every other session, not only the current browser.
  const changedPassword = `${newPassword}Changed-462`;
  const changeContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const changePage = await changeContext.newPage();
  await changePage.goto(`${base}/login.html`);
  await changePage.locator('#username').fill(username);
  await changePage.locator('#pwd').fill(newPassword);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await changePage.locator('#loginForm button[type="submit"]').click();
  await changePage.waitForURL('**/index.html', { timeout: 15000 });
  assert.equal(await changePage.evaluate(async () => (await fetch('/api/v1/auth/me')).status), 200,
    'independent session must be authenticated before password change');
  assert.equal(await secondarySessionStatus(changePage), 200,
    'password-change test session must also be readable by the second application instance');
  const changeResult = await page.evaluate(async ({ currentPassword, nextPassword }) => {
    const csrf = await (await fetch('/api/v1/auth/csrf', { credentials: 'same-origin' })).json();
    const response = await fetch('/api/v1/auth/change-password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
      body: JSON.stringify({ currentPassword, newPassword: nextPassword })
    });
    return { status: response.status, body: await response.text() };
  }, { currentPassword: newPassword, nextPassword: changedPassword });
  assert.equal(changeResult.status, 200, `password change should succeed: ${changeResult.body}`);
  assert.equal(await secondarySessionStatus(changePage), 401,
    'password change must revoke the shared session when checked on a different application instance');
  assert.equal(await changePage.evaluate(async () => (await fetch('/api/v1/auth/me')).status), 401,
    'password change must revoke a second independently authenticated session');
  assert.equal(await page.evaluate(async () => (await fetch('/api/v1/auth/me')).status), 200,
    'password change should preserve the session that performed the change after refreshing its password version');
  await changeContext.close();
  await page.goto(`${base}/login.html`);
  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(newPassword);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('#loginError').waitFor({ state: 'visible' });
  await page.locator('#username').fill(username);
  await page.locator('#pwd').fill(changedPassword);
  await new Promise(resolve => setTimeout(resolve, edgeRateLimitInterval));

  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForURL('**/index.html', { timeout: 15000 });

  // Logout invalidates the authenticated session.
  await page.evaluate(() => fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' }));
  const sessionAfterLogout = await page.evaluate(async () => (await (await fetch('/api/v1/auth/session')).json()).authenticated);
  assert.equal(sessionAfterLogout, false);

  // Production CORS rejects an unapproved browser origin.
  const cors = await context.request.fetch(`${base}/api/v1/auth/session`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://untrusted.example.invalid',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,x-xsrf-token'
    }
  });
  assert.equal(cors.headers()['access-control-allow-origin'], undefined);
  const allowedCors = await context.request.fetch(`${base}/api/v1/auth/session`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://trusted.localhost',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,x-xsrf-token'
    }
  });
  console.log('Allowed CORS preflight status and headers:', allowedCors.status(), JSON.stringify(allowedCors.headers()));
  assert.equal(allowedCors.headers()['access-control-allow-origin'], 'https://trusted.localhost',
    'configured browser origin must receive the exact CORS allow-origin value');

  // Application logs must not contain SMTP credentials, reset tokens, or token URLs.
  const appLogs = (await Promise.all([
    readFile('/tmp/pr460-app.log', 'utf8').catch(() => ''),
    readFile('/tmp/pr460-app2.log', 'utf8').catch(() => '')
  ])).join('\n');
  assert.ok(appLogs.length > 0, 'application logs must be available for the secrecy check');
  assert.equal(appLogs.includes('mailpit-ci-password'), false, 'SMTP password must never appear in application logs');
  assert.equal(appLogs.includes(expiredToken), false, 'expired reset token must never appear in application logs');
  assert.equal(appLogs.includes(replacementToken), false, 'active reset token must never appear in application logs');
  assert.doesNotMatch(appLogs, /reset-password(?:\.html)?\?token=[A-Za-z0-9_-]{30,}/i, 'reset token URLs must never appear in application logs');

  console.log('PR463 verification passed: SMTP delivery, expired-token rejection, one-time token use, password reset, log-secret checks, session rotation/revocation, HTTPS cookie flags, and CORS rejection.');
} finally {
  await browser.close();
}
