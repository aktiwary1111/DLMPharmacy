(() => {
  const byId = id => document.getElementById(id);
  const setText = (id, value, fallback = '') => { const node = byId(id); if (node) node.textContent = value ?? fallback; };
  const identifierType = byId('loginIdentifierType');
  const username = byId('username');
  const identifierLabel = byId('loginUsernameLabel');
  const password = byId('pwd');
  const togglePassword = byId('togglePwd');
  const loginForm = byId('loginForm');
  const errorBox = byId('loginError');
  const helpText = byId('loginPasswordHelp');
  let showLabel = 'Show';
  let hideLabel = 'Hide';

  const syncIdentifier = () => {
    const mobile = identifierType.value === 'MOBILE';
    const label = mobile ? 'Mobile Number' : 'Employee ID';
    identifierLabel.textContent = `${label} *`;
    username.placeholder = mobile ? 'Enter Mobile Number' : 'Enter Employee ID';
    username.inputMode = mobile ? 'tel' : 'text';
    username.autocomplete = mobile ? 'tel' : 'username';
    username.maxLength = mobile ? 20 : 64;
  };
  identifierType.addEventListener('change', syncIdentifier);
  syncIdentifier();

  (async () => {
    try {
      const response = await fetch('/api/public/branding', { credentials: 'same-origin' });
      if (!response.ok) return;
      const branding = await response.json();
      setText('loginClinic', branding.clinic_name, 'DLM Pharmacy');
      setText('loginTag', 'आपका स्वास्थ्य, हमारी प्राथमिकता');
      setText('loginRememberLabel', branding.login_remember_label, 'Remember me');
      setText('loginSigninLabel', 'Sign In');
      setText('loginSecurityNotice', 'Your account is protected with authorized access only.');
      setText('loginCopyright', `© ${new Date().getFullYear()} DLM Pharmacy. All rights reserved.`);
      showLabel = branding.login_show_password_label || 'Show';
      hideLabel = branding.login_hide_password_label || 'Hide';
      togglePassword.setAttribute('aria-label', showLabel + ' password');
      const logo = '/dlm-leaf-logo.png';
      byId('loginLogo').src = logo;
      byId('loginHeaderLogo').src = logo;
    } catch (_) {
      // The login form remains available with its static branded defaults.
    }
  })();

  togglePassword.addEventListener('click', () => {
    const reveal = password.type === 'password';
    password.type = reveal ? 'text' : 'password';
    togglePassword.setAttribute('aria-label', (reveal ? hideLabel : showLabel) + ' password');
    togglePassword.title = (reveal ? hideLabel : showLabel) + ' password';
    togglePassword.innerHTML = reveal
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 9.8 7 9.8 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.6 8 2.2 12 2.2 12s3.4 7 9.8 7c1.2 0 2.3-.2 3.3-.6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.2 12s3.4-6 9.8-6 9.8 6 9.8 6-3.4 6-9.8 6-9.8-6-9.8-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
  });

  byId('forgotPassword').addEventListener('click', async () => {
    const email = window.prompt('Enter the email address registered to your DLM Pharmacy account:');
    if (!email || !email.trim()) return;
    helpText.textContent = 'Requesting password reset…';
    helpText.classList.add('emphasis');
    try {
      const response = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail: email.trim() })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Unable to submit the reset request.');
      helpText.textContent = 'If this email belongs to an active account and email delivery is configured, a one-time reset token will arrive shortly. Open the reset password page and enter that token.';
      let link = byId('openResetPassword');
      if (!link) { link = document.createElement('a'); link.id = 'openResetPassword'; link.href = '/reset-password.html'; link.textContent = 'Open reset password page'; link.className = 'login-setup-link'; helpText.insertAdjacentElement('afterend', link); }
    } catch (error) {
      helpText.textContent = error.message || 'Unable to submit the reset request. Please contact your administrator.';
    }
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    errorBox.hidden = true;
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.value.trim(),
          password: password.value,
          loginIdentifierType: identifierType.value
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Incorrect username or password. Please try again.');
      sessionStorage.setItem('DLM_V2_AUTHENTICATED', 'true');
      if (data.activeBranchSelectionRequired === true) sessionStorage.setItem('DLM_V2_ACTIVE_BRANCH_SELECTION_REQUIRED', 'true');
      else sessionStorage.removeItem('DLM_V2_ACTIVE_BRANCH_SELECTION_REQUIRED');
      if (data.passwordChangeRequired === true) { location.href = 'change-password.html'; return; }
      if (data.activeBranchSelectionRequired === true) {
        sessionStorage.removeItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED');
        location.href = 'active-branch.html'; return;
      }
      sessionStorage.setItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED', 'true');
      location.href = 'index.html';
    } catch (error) {
      errorBox.textContent = error.message || 'Incorrect username or password. Please try again.';
      errorBox.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  // Expose first-time setup only when the platform has not yet been configured.
  (async () => {
    try {
      const response = await fetch('/api/v1/setup/status', { credentials: 'same-origin' });
      if (!response.ok) return;
      const status = await response.json();
      if (status.configured || document.querySelector('.login-setup-link')) return;
      const link = document.createElement('a');
      link.href = '/setup.html'; link.textContent = 'First-time setup'; link.className = 'login-setup-link';
      loginForm.appendChild(link);
    } catch (_) { /* Setup link stays hidden when setup status is unavailable. */ }
  })();
})();
