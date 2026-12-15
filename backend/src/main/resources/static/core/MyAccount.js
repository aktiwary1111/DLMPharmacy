(function () {
  'use strict';
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const text = value => value == null || String(value).trim() === '' ? 'Not registered' : String(value);
  function field(label, value) {
    return '<div class="dlm-account-field"><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(text(value)) + '</strong></div>';
  }
  async function openAccount() {
    const menu = document.getElementById('accountMenu');
    if (menu) menu.hidden = true;
    const button = document.getElementById('accountButton');
    if (button) button.setAttribute('aria-expanded', 'false');
    let host = document.getElementById('dlmMyAccountHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'dlmMyAccountHost';
      document.body.appendChild(host);
    }
    host.innerHTML = '<div class="dlm-account-backdrop"><section class="dlm-account-dialog" role="dialog" aria-modal="true" aria-labelledby="dlmAccountTitle"><div class="dlm-account-heading"><span class="dlm-account-avatar">♙</span><h2 id="dlmAccountTitle">My Account</h2><button type="button" class="dlm-account-close" aria-label="Close">×</button></div><div class="dlm-account-content"><p>Loading your account details…</p></div><div class="dlm-account-actions"><button type="button" class="dlm-account-close secondary">Close</button></div></section></div>';
    const backdrop = host.querySelector('.dlm-account-backdrop');
    const close = () => { host.innerHTML = ''; };
    host.querySelectorAll('.dlm-account-close').forEach(item => item.addEventListener('click', close));
    backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
    const onKey = event => { if (event.key === 'Escape' && host.firstElementChild) { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
    try {
      const response = await fetch('/api/v1/auth/me', { credentials: 'same-origin', headers: { 'Accept':'application/json' } });
      if (response.status === 401) { location.href = '/login.html'; return; }
      if (!response.ok) throw new Error('Unable to load account details (' + response.status + ').');
      const data = await response.json();
      const branches = Array.isArray(data.authorizedBranches) ? data.authorizedBranches : [];
      const active = data.activeBranch || null;
      const defaultBranch = data.defaultBranch || null;
      const role = data.roleLabel === 'Platform Super Admin' ? data.roleLabel :
        (Array.isArray(data.roles) ? data.roles.map(x => String(x).replace(/^ROLE_/, '').replaceAll('_',' ')).join(', ') : text(data.roleLabel));
      const activeName = active?.name || (active ? active.code : null);
      const defaultName = defaultBranch?.name || (defaultBranch ? defaultBranch.code : null);
      const authorizedNames = branches.map(item => item.name || item.code).filter(Boolean).join(', ');
      host.querySelector('.dlm-account-content').innerHTML =
        '<section class="dlm-account-section"><h3>Account Information</h3><div class="dlm-account-grid">' +
        field('Username', data.username) + field('Registered Email', data.email) +
        field('Registered Mobile Number', data.mobile) + field('Role', role) +
        field('Account Status', data.active === true && String(data.accountStatus).toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive') +
        '</div></section>' +
        '<section class="dlm-account-section"><h3>Branch Information</h3><div class="dlm-account-grid">' +
        field('Active Branch', activeName) + field('Default Branch', defaultName) +
        field('Authorized Branches', authorizedNames || 'No authorized branches') +
        '</div></section>';
    } catch (error) {
      host.querySelector('.dlm-account-content').innerHTML = '<p class="dlm-account-error">' + escapeHtml(error.message || 'Unable to load account details.') + '</p>';
    }
    host.querySelector('.dlm-account-close')?.focus();
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('myAccountBtn')?.addEventListener('click', openAccount);
  });
  window.DLMMyAccount = { open: openAccount };
})();