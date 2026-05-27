import './style.css'

const STORAGE_KEY = 'etroy-api-explorer-state-v2'

const validAuthorizeQuery = {
  response_type: 'code',
  client_id: '{{clientId}}',
  redirect_uri: '{{redirectUri}}',
  scope: 'openid profile email offline_access',
  state: '{{state}}',
  nonce: '{{nonce}}',
  code_challenge: '{{codeChallenge}}',
  code_challenge_method: 'S256',
}

const tokenCodeBody = {
  grant_type: 'authorization_code',
  code: '{{authorizationCode}}',
  redirect_uri: '{{redirectUri}}',
  client_id: '{{clientId}}',
  code_verifier: '{{codeVerifier}}',
}

const refreshTokenBody = {
  grant_type: 'refresh_token',
  refresh_token: '{{refreshToken}}',
  client_id: '{{clientId}}',
}

const clientCreateBody = {
  name: 'API Explorer Client',
  redirectUris: ['{{redirectUri}}'],
  postLogoutRedirectUris: ['{{postLogoutRedirectUri}}'],
  allowedScopes: ['openid', 'profile', 'email', 'offline_access'],
  grantTypes: ['authorization_code', 'refresh_token'],
  responseTypes: ['code'],
}

const clientUpdateBody = {
  name: 'API Explorer Client Updated',
  redirectUris: ['{{redirectUri}}'],
  postLogoutRedirectUris: ['{{postLogoutRedirectUri}}'],
  allowedScopes: ['openid', 'profile', 'email', 'offline_access'],
  grantTypes: ['authorization_code', 'refresh_token'],
  responseTypes: ['code'],
}

const withoutKeys = (source, keys) =>
  Object.fromEntries(Object.entries(source).filter(([key]) => !keys.includes(key)))

const caseDescription = (expected, actual = 'Passed in the supplied report.') =>
  `Expected: ${expected} Actual: ${actual}`

const tc = (no, group, name, method, path, expected, config = {}) => ({
  id: `tc-${String(no).padStart(2, '0')}`,
  name: `${String(no).padStart(2, '0')} ${name}`,
  method,
  path,
  description: caseDescription(expected, config.actual),
  group,
  ...config,
})

const groupCases = (cases) => {
  const groups = []
  cases.forEach((endpoint) => {
    let group = groups.find((item) => item.title === endpoint.group)
    if (!group) {
      group = {
        id: endpoint.group.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        title: endpoint.group,
        endpoints: [],
      }
      groups.push(group)
    }
    const { group: _group, ...cleanEndpoint } = endpoint
    group.endpoints.push(cleanEndpoint)
  })
  return groups
}

const endpointGroups = groupCases([
  tc(1, 'Identity & Login', 'Create User', 'POST', '/register', 'Create user returns 200/201 and safe user fields.', {
    body: { email: '{{userEmail}}', password: '{{userPassword}}', name: 'API Explorer User' },
  }),
  tc(2, 'Identity & Login', 'Duplicate Email Rejected', 'POST', '/register', 'Duplicate email returns controlled 400/409 without internals.', {
    body: { email: '{{userEmail}}', password: '{{userPassword}}', name: 'Duplicate User' },
  }),
  tc(3, 'Identity & Login', 'Valid Login', 'POST', '/login', 'Valid credentials return sanitized identity only.', {
    body: { email: '{{userEmail}}', password: '{{userPassword}}' },
  }),
  tc(4, 'Identity & Login', 'Wrong Password', 'POST', '/login', 'Wrong password returns generic 401 credential error.', {
    body: { email: '{{userEmail}}', password: '{{wrongPassword}}' },
  }),
  tc(5, 'Identity & Login', 'Unknown Email', 'POST', '/login', 'Unknown email returns generic 401 credential error.', {
    body: { email: '{{unknownEmail}}', password: '{{userPassword}}' },
  }),
  tc(6, 'Identity & Login', 'Invalid Login Input', 'POST', '/login', 'Invalid login input returns controlled 400 validation error.', {
    body: { email: 'not-an-email', password: '' },
  }),
  tc(7, 'Verification & Reset', 'Request Email Verification', 'POST', '/verification/request', 'Request is accepted without exposing raw token or hash.', {
    body: { userId: '{{subject}}' },
  }),
  tc(8, 'Verification & Reset', 'Confirm Email Verification', 'POST', '/verification/confirm', 'Valid token confirms verification without exposing token data.', {
    body: { token: '{{verificationToken}}' },
  }),
  tc(9, 'Verification & Reset', 'Reuse Verification Token', 'POST', '/verification/confirm', 'Reused verification token is rejected with controlled error.', {
    body: { token: '{{verificationToken}}' },
  }),
  tc(10, 'Verification & Reset', 'Expired Verification Token', 'POST', '/verification/confirm', 'Expired verification token is rejected with controlled error.', {
    body: { token: '{{expiredVerificationToken}}' },
  }),
  tc(11, 'Verification & Reset', 'Request Password Reset', 'POST', '/password-reset/request', 'Password reset request is accepted without exposing token data.', {
    body: { email: '{{userEmail}}' },
  }),
  tc(12, 'Verification & Reset', 'Password Reset Unknown Email', 'POST', '/password-reset/request', 'Unknown email behavior is non-revealing.', {
    body: { email: '{{unknownEmail}}' },
  }),
  tc(13, 'Verification & Reset', 'Confirm Password Reset', 'POST', '/password-reset/confirm', 'Valid reset token updates password without exposing token data.', {
    body: { token: '{{passwordResetToken}}', newPassword: '{{newPassword}}' },
  }),
  tc(14, 'Verification & Reset', 'Login With New Password', 'POST', '/login', 'Login succeeds with the new password after reset.', {
    body: { email: '{{userEmail}}', password: '{{newPassword}}' },
  }),
  tc(15, 'Verification & Reset', 'Reuse Password Reset Token', 'POST', '/password-reset/confirm', 'Reused reset token is rejected.', {
    body: { token: '{{passwordResetToken}}', newPassword: '{{newPassword}}' },
  }),
  tc(16, 'Verification & Reset', 'Expired Password Reset Token', 'POST', '/password-reset/confirm', 'Expired reset token is rejected.', {
    body: { token: '{{expiredPasswordResetToken}}', newPassword: '{{newPassword}}' },
  }),
  tc(17, 'Authorization & Tokens', 'Valid Authorization Request', 'GET', '/authorize', 'Valid OIDC authorization request passes validation.', {
    query: validAuthorizeQuery,
  }),
  tc(18, 'Authorization & Tokens', 'Missing Response Type', 'GET', '/authorize', 'Missing response_type returns controlled error.', {
    query: withoutKeys(validAuthorizeQuery, ['response_type']),
  }),
  tc(19, 'Authorization & Tokens', 'Invalid Response Type', 'GET', '/authorize', 'Unsupported response type is rejected.', {
    query: { ...validAuthorizeQuery, response_type: 'token' },
  }),
  tc(20, 'Authorization & Tokens', 'Invalid Client ID', 'GET', '/authorize', 'Unknown or invalid client is rejected.', {
    query: { ...validAuthorizeQuery, client_id: '{{invalidClientId}}' },
  }),
  tc(21, 'Authorization & Tokens', 'Invalid Redirect URI', 'GET', '/authorize', 'Unregistered redirect URI is rejected.', {
    query: { ...validAuthorizeQuery, redirect_uri: '{{invalidRedirectUri}}' },
  }),
  tc(22, 'Authorization & Tokens', 'Missing PKCE Challenge', 'GET', '/authorize', 'Missing code_challenge is rejected.', {
    query: withoutKeys(validAuthorizeQuery, ['code_challenge']),
  }),
  tc(23, 'Authorization & Tokens', 'Invalid PKCE Method', 'GET', '/authorize', 'Non-S256 PKCE method is rejected.', {
    query: { ...validAuthorizeQuery, code_challenge_method: 'plain' },
  }),
  tc(24, 'Authorization & Tokens', 'Continue Authorization', 'POST', '/authorize/decision', 'Valid continuation issues authorization code or redirect result.', {
    body: { interaction_id: '{{interactionId}}', decision: 'approve' },
  }),
  tc(25, 'Authorization & Tokens', 'Continue Auth Wrong Password', 'POST', '/authorize/decision', 'Invalid continuation credentials are rejected without leaking details.', {
    body: { interaction_id: '{{interactionId}}', decision: 'deny' },
  }),
  tc(26, 'Authorization & Tokens', 'Token Exchange', 'POST', '/token', 'Valid authorization code exchange returns token response.', {
    contentType: 'form',
    body: tokenCodeBody,
  }),
  tc(27, 'Authorization & Tokens', 'Invalid Token Exchange', 'POST', '/token', 'Invalid, missing, reused, expired code or PKCE mismatch is rejected.', {
    contentType: 'form',
    body: { ...tokenCodeBody, code: '{{invalidAuthorizationCode}}' },
  }),
  tc(28, 'Authorization & Tokens', 'JWT Access Token', 'POST', '/token', 'Token response includes JWT access token.', {
    contentType: 'form',
    body: tokenCodeBody,
  }),
  tc(29, 'Authorization & Tokens', 'ID Token', 'POST', '/token', 'Token response includes signed ID Token.', {
    contentType: 'form',
    body: tokenCodeBody,
  }),
  tc(30, 'Authorization & Tokens', 'UserInfo Valid Token', 'GET', '/userinfo', 'Valid access token returns allowed claims.', {
    auth: true,
  }),
  tc(31, 'Authorization & Tokens', 'UserInfo Invalid JWT', 'GET', '/userinfo', 'Invalid JWT is rejected.', {
    headers: { Authorization: 'Bearer {{invalidJwt}}' },
  }),
  tc(32, 'Authorization & Tokens', 'UserInfo No Authorization', 'GET', '/userinfo', 'Missing authorization header is rejected.'),
  tc(33, 'Authorization & Tokens', 'Refresh Token Issued', 'POST', '/token', 'Authorization-code exchange returns refresh token when expected.', {
    contentType: 'form',
    body: tokenCodeBody,
  }),
  tc(34, 'Authorization & Tokens', 'Refresh Token Grant', 'POST', '/token', 'Valid refresh token returns a new access token.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(35, 'Authorization & Tokens', 'Missing Refresh Token', 'POST', '/token', 'Missing refresh token is rejected.', {
    contentType: 'form',
    body: withoutKeys(refreshTokenBody, ['refresh_token']),
  }),
  tc(36, 'Authorization & Tokens', 'Invalid Refresh Token', 'POST', '/token', 'Invalid refresh token is rejected without exposing internals.', {
    contentType: 'form',
    body: { ...refreshTokenBody, refresh_token: '{{invalidRefreshToken}}' },
  }),
  tc(37, 'Authorization & Tokens', 'Client Mismatch Refresh', 'POST', '/token', 'Refresh token bound to another client is rejected.', {
    contentType: 'form',
    body: { ...refreshTokenBody, client_id: '{{otherClientId}}' },
  }),
  tc(38, 'Authorization & Tokens', 'Refresh Token Rotation', 'POST', '/token', 'Refresh succeeds and rotates refresh token.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(39, 'Authorization & Tokens', 'Old Refresh Token Reuse', 'POST', '/token', 'Reuse of old refresh token is rejected.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(40, 'Authorization & Tokens', 'Compromised Token Family', 'POST', '/token', 'Reuse detection blocks compromised token family.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(41, 'Authorization & Tokens', 'Concurrent Refresh Check', 'POST', '/token', 'Concurrent refresh behavior is controlled.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(42, 'Token Lifecycle', 'Introspect Active Token', 'POST', '/introspect', 'Active refresh token returns active status.', {
    contentType: 'form',
    body: { token: '{{refreshToken}}', token_type_hint: 'refresh_token', client_id: '{{clientId}}' },
  }),
  tc(43, 'Token Lifecycle', 'Revoke Refresh Token', 'POST', '/revoke', 'Refresh token is revoked successfully.', {
    contentType: 'form',
    body: { token: '{{refreshToken}}', token_type_hint: 'refresh_token', client_id: '{{clientId}}' },
  }),
  tc(44, 'Token Lifecycle', 'Revoked Refresh Reuse', 'POST', '/token', 'Revoked refresh token cannot be used.', {
    contentType: 'form',
    body: refreshTokenBody,
  }),
  tc(45, 'Token Lifecycle', 'Introspect Revoked Token', 'POST', '/introspect', 'Revoked token returns inactive.', {
    contentType: 'form',
    body: { token: '{{refreshToken}}', token_type_hint: 'refresh_token', client_id: '{{clientId}}' },
  }),
  tc(46, 'Token Lifecycle', 'Introspect Invalid Token', 'POST', '/introspect', 'Invalid token returns inactive without revealing internals.', {
    contentType: 'form',
    body: { token: '{{invalidRefreshToken}}', token_type_hint: 'refresh_token', client_id: '{{clientId}}' },
  }),
  tc(47, 'Token Lifecycle', 'Revoke Unknown Token', 'POST', '/revoke', 'Unknown token revoke is non-revealing or idempotent.', {
    contentType: 'form',
    body: { token: '{{invalidRefreshToken}}', token_type_hint: 'refresh_token', client_id: '{{clientId}}' },
  }),
  tc(48, 'Sessions & Logout', 'Start Auth Session', 'GET', '/authorize', 'Authorization flow can start and prepare session behavior.', {
    query: validAuthorizeQuery,
  }),
  tc(49, 'Sessions & Logout', 'Create Session', 'POST', '/login', 'Valid continuation creates session cookie.', {
    body: { email: '{{userEmail}}', password: '{{userPassword}}' },
  }),
  tc(50, 'Sessions & Logout', 'SSO Reuse', 'GET', '/authorize', 'Active session allows SSO reuse.', {
    query: validAuthorizeQuery,
  }),
  tc(51, 'Sessions & Logout', 'SSO Invalid Client Guard', 'GET', '/authorize', 'SSO does not bypass invalid client validation.', {
    query: { ...validAuthorizeQuery, client_id: '{{invalidClientId}}' },
  }),
  tc(52, 'Sessions & Logout', 'SSO Invalid Redirect Guard', 'GET', '/authorize', 'SSO does not bypass redirect URI validation.', {
    query: { ...validAuthorizeQuery, redirect_uri: '{{invalidRedirectUri}}' },
  }),
  tc(53, 'Sessions & Logout', 'Missing Session Path', 'GET', '/authorize', 'Missing session requires normal authentication path.', {
    query: validAuthorizeQuery,
  }),
  tc(54, 'Sessions & Logout', 'Logout Active Session', 'POST', '/logout', 'Logout invalidates active session.', {
    headers: { 'x-oidc-csrf-token': '{{csrfToken}}' },
    body: { csrf_token: '{{csrfToken}}' },
  }),
  tc(55, 'Sessions & Logout', 'Idempotent Logout', 'POST', '/logout', 'Repeated logout is safe and idempotent.', {
    body: {},
  }),
  tc(56, 'Sessions & Logout', 'Logout Blocks SSO Reuse', 'GET', '/authorize', 'Logged-out session cannot be reused for SSO.', {
    query: validAuthorizeQuery,
  }),
  tc(57, 'Sessions & Logout', 'Logout Without Cookie', 'POST', '/logout', 'Missing session cookie is handled safely.', {
    body: {},
  }),
  tc(58, 'Sessions & Logout', 'Logout Invalid CSRF', 'POST', '/logout', 'Invalid CSRF is rejected when CSRF is required.', {
    headers: { 'x-oidc-csrf-token': 'invalid-csrf-token' },
    body: { csrf_token: 'invalid-csrf-token' },
  }),
  tc(59, 'Sessions & Logout', 'Valid Post Logout Redirect', 'POST', '/logout', 'Valid post-logout redirect is accepted.', {
    headers: { 'x-oidc-csrf-token': '{{csrfToken}}' },
    body: {
      client_id: '{{clientId}}',
      post_logout_redirect_uri: '{{postLogoutRedirectUri}}',
      state: '{{state}}',
      csrf_token: '{{csrfToken}}',
    },
  }),
  tc(60, 'Sessions & Logout', 'Invalid Post Logout Redirect', 'POST', '/logout', 'Invalid post-logout redirect is rejected.', {
    body: {
      client_id: '{{clientId}}',
      post_logout_redirect_uri: '{{invalidRedirectUri}}',
      state: '{{state}}',
    },
  }),
  tc(61, 'Admin Users', 'Audit Event Security Action', 'POST', '/admin/users', 'Security-relevant admin action records audit event safely.', {
    admin: true,
    body: { email: '{{adminUserEmail}}', password: '{{userPassword}}', name: 'Audit User', email_verified: true },
  }),
  tc(62, 'Admin Users', 'Create Admin User', 'POST', '/admin/users', 'Admin-provisioned user is created safely.', {
    admin: true,
    body: { email: '{{adminUserEmail}}', password: '{{userPassword}}', name: 'Admin User', email_verified: true },
  }),
  tc(63, 'Admin Users', 'Duplicate Admin User', 'POST', '/admin/users', 'Duplicate admin-provisioned user is rejected.', {
    admin: true,
    body: { email: '{{adminUserEmail}}', password: '{{userPassword}}', name: 'Duplicate Admin User', email_verified: true },
  }),
  tc(64, 'Admin Users', 'Get Admin User View', 'GET', '/admin/users/{sub}', 'Bounded admin user view is returned without sensitive fields.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
  }),
  tc(65, 'Admin Users', 'Disable User', 'POST', '/admin/users/{sub}/disable', 'User is disabled safely without exposing sensitive fields.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
  }),
  tc(66, 'Admin Users', 'Enable User', 'POST', '/admin/users/{sub}/enable', 'User is enabled safely without exposing sensitive fields.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
  }),
  tc(67, 'Admin Users', 'Update Controlled Profile', 'PATCH', '/admin/users/{sub}/profile', 'Only approved profile fields are updated.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
    body: { name: 'Updated API Explorer User', avatar_url: 'https://example.com/avatar.png' },
  }),
  tc(68, 'Admin Users', 'Reject Forbidden Profile Mutation', 'PATCH', '/admin/users/{sub}/profile', 'Forbidden user fields are rejected.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
    body: { email: 'changed@example.com', password_hash: 'forbidden' },
  }),
  tc(69, 'Admin Users', 'Mark Email Verified', 'POST', '/admin/users/{sub}/email-verification/mark-verified', 'Admin override marks email as verified safely.', {
    admin: true,
    pathParams: { sub: '{{subject}}' },
  }),
  tc(70, 'Admin Clients', 'Create OIDC Client', 'POST', '/admin/clients', 'Client is created and one-time raw secret is returned without hash exposure.', {
    admin: true,
    body: clientCreateBody,
  }),
  tc(71, 'Admin Clients', 'Reject Client Secret Fields', 'POST', '/admin/clients', 'Supplied client id, secret, or secret hash is rejected.', {
    admin: true,
    body: { ...clientCreateBody, clientId: '{{clientId}}', clientSecret: 'forbidden', clientSecretHash: 'forbidden' },
  }),
  tc(72, 'Admin Clients', 'Get Client', 'GET', '/admin/clients/{clientId}', 'Client metadata is returned without raw secret or secret hash.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
  }),
  tc(73, 'Admin Clients', 'List Clients', 'GET', '/admin/clients', 'Client list does not expose secrets.', {
    admin: true,
  }),
  tc(74, 'Admin Clients', 'Update Client Metadata', 'PATCH', '/admin/clients/{clientId}', 'Controlled mutable client metadata can be updated.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
    body: clientUpdateBody,
  }),
  tc(75, 'Admin Clients', 'Reject Forbidden Client Update', 'PATCH', '/admin/clients/{clientId}', 'Forbidden client metadata mutation is rejected.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
    body: { clientId: '{{invalidClientId}}', clientSecret: 'forbidden', clientSecretHash: 'forbidden' },
  }),
  tc(76, 'Admin Clients', 'Reject Wildcard Redirect URI', 'PATCH', '/admin/clients/{clientId}', 'Wildcard redirect URI is rejected.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
    body: { redirectUris: ['https://*.example.com/callback'] },
  }),
  tc(77, 'Admin Clients', 'Reject Redirect Abuse', 'GET', '/authorize', 'Prefix or substring redirect URI abuse is rejected.', {
    query: { ...validAuthorizeQuery, redirect_uri: 'http://localhost:5173/callback.evil.example' },
  }),
  tc(78, 'Admin Clients', 'Reject Unknown Grant Type', 'PATCH', '/admin/clients/{clientId}', 'Unknown grant type is rejected.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
    body: { grantTypes: ['authorization_code', 'unknown_grant'] },
  }),
  tc(79, 'Admin Clients', 'Rotate Client Secret', 'POST', '/admin/clients/{clientId}/rotate-secret', 'New raw client secret is returned once without exposing hash.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
  }),
  tc(80, 'Admin Clients', 'Disable Client', 'POST', '/admin/clients/{clientId}/disable', 'Client is disabled and no longer validates as active.', {
    admin: true,
    pathParams: { clientId: '{{clientId}}' },
  }),
  tc(81, 'System & Security', 'Health Endpoint', 'GET', '/health', 'Health endpoint returns successful operational status.'),
  tc(82, 'System & Security', 'Readiness Endpoint Healthy', 'GET', '/ready', 'Readiness endpoint returns healthy when dependencies are available.'),
  tc(83, 'System & Security', 'Readiness Dependency Down', 'GET', '/ready', 'Dependency-down state is reported safely.'),
  tc(84, 'System & Security', 'Metrics Endpoint', 'GET', '/metrics', 'Metrics endpoint returns safe aggregate metrics.'),
  tc(85, 'System & Security', 'Correlation Header', 'GET', '/health', 'Request correlation header behavior is present.', {
    headers: { 'x-correlation-id': '{{correlationId}}' },
  }),
  tc(86, 'System & Security', 'JWKS Endpoint', 'GET', '/jwks', 'JWKS endpoint returns public key set safely.'),
  tc(87, 'System & Security', 'JWT Header Contains KID', 'POST', '/token', 'JWT header includes kid for key identification.', {
    contentType: 'form',
    body: tokenCodeBody,
  }),
])

const defaultEnv = {
  baseUrl: 'http://localhost:3000',
  adminSub: 'admin-123',
  accessToken: '',
  idToken: '',
  refreshToken: '',
  clientId: 'etroy-web',
  clientSecret: '',
  invalidClientId: 'invalid-client',
  otherClientId: 'other-client',
  redirectUri: 'http://localhost:5173/callback',
  postLogoutRedirectUri: 'http://localhost:5173/logout/callback',
  invalidRedirectUri: 'http://localhost:9999/callback',
  authorizationCode: '',
  invalidAuthorizationCode: 'invalid-authorization-code',
  codeVerifier: 'change-me-code-verifier',
  codeChallenge: 'change-me-code-challenge',
  interactionId: '',
  state: 'api-explorer-state',
  nonce: 'api-explorer-nonce',
  userEmail: 'user@example.com',
  adminUserEmail: 'admin-user@example.com',
  unknownEmail: 'unknown@example.com',
  userPassword: 'Password123!',
  wrongPassword: 'WrongPassword123!',
  newPassword: 'NewPassword123!',
  subject: 'user-sub',
  verificationToken: '',
  expiredVerificationToken: 'expired-verification-token',
  passwordResetToken: '',
  expiredPasswordResetToken: 'expired-password-reset-token',
  invalidRefreshToken: 'invalid-refresh-token',
  invalidJwt: 'invalid.jwt.value',
  csrfToken: '',
  correlationId: 'api-explorer-correlation-id',
}

const state = {
  endpoint: null,
  env: { ...defaultEnv },
  history: [],
  filter: '',
}

const elements = {}

function init() {
  cacheElements()
  loadState()
  renderEnvironment()
  renderEndpointGroups()
  bindEvents()
  selectEndpoint(findEndpoint(state.selectedEndpointId) || endpointGroups[0].endpoints[0])
  renderHistory()
}

function cacheElements() {
  const ids = [
    'endpointGroups',
    'caseSearch',
    'baseUrlInput',
    'adminSubInput',
    'accessTokenInput',
    'idTokenInput',
    'refreshTokenInput',
    'clientIdInput',
    'clientSecretInput',
    'invalidClientIdInput',
    'otherClientIdInput',
    'redirectUriInput',
    'postLogoutRedirectUriInput',
    'invalidRedirectUriInput',
    'authorizationCodeInput',
    'invalidAuthorizationCodeInput',
    'codeVerifierInput',
    'codeChallengeInput',
    'interactionIdInput',
    'stateInput',
    'nonceInput',
    'userEmailInput',
    'adminUserEmailInput',
    'unknownEmailInput',
    'userPasswordInput',
    'wrongPasswordInput',
    'newPasswordInput',
    'subjectInput',
    'verificationTokenInput',
    'expiredVerificationTokenInput',
    'passwordResetTokenInput',
    'expiredPasswordResetTokenInput',
    'invalidRefreshTokenInput',
    'invalidJwtInput',
    'csrfTokenInput',
    'correlationIdInput',
    'activeEndpointName',
    'activeEndpointDescription',
    'methodBadge',
    'requestUrl',
    'requestQuery',
    'requestPathParams',
    'requestHeaders',
    'requestBody',
    'contentTypeSelect',
    'bodyGroup',
    'sendBtn',
    'authorizeOpenBtn',
    'resetBtn',
    'curlBtn',
    'responseStatusArea',
    'statusBadge',
    'responseTime',
    'responseSize',
    'responseHeaders',
    'responseBody',
    'historyList',
    'clearHistoryBtn',
    'copyResponseBtn',
  ]

  ids.forEach((id) => {
    elements[id] = document.getElementById(id)
  })
}

function bindEvents() {
  elements.sendBtn.addEventListener('click', sendRequest)
  elements.authorizeOpenBtn.addEventListener('click', openAuthorizeUrl)
  elements.resetBtn.addEventListener('click', resetActiveCase)
  elements.curlBtn.addEventListener('click', copyCurl)
  elements.clearHistoryBtn.addEventListener('click', clearHistory)
  elements.copyResponseBtn.addEventListener('click', copyResponse)
  elements.caseSearch.addEventListener('input', (event) => {
    state.filter = event.target.value.trim().toLowerCase()
    renderEndpointGroups()
  })

  getEnvInputEntries().forEach(([key, input]) => {
    input.addEventListener('input', () => {
      state.env[key] = input.value
      saveState()
    })
  })
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    state.env = { ...defaultEnv, ...(stored.env || {}) }
    state.history = Array.isArray(stored.history) ? stored.history.slice(0, 20) : []
    state.selectedEndpointId = stored.selectedEndpointId
  } catch {
    state.env = { ...defaultEnv }
    state.history = []
  }
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      env: state.env,
      history: state.history.slice(0, 20),
      selectedEndpointId: state.endpoint?.id,
    }),
  )
}

function getEnvInputEntries() {
  return [
    ['baseUrl', elements.baseUrlInput],
    ['adminSub', elements.adminSubInput],
    ['accessToken', elements.accessTokenInput],
    ['idToken', elements.idTokenInput],
    ['refreshToken', elements.refreshTokenInput],
    ['clientId', elements.clientIdInput],
    ['clientSecret', elements.clientSecretInput],
    ['invalidClientId', elements.invalidClientIdInput],
    ['otherClientId', elements.otherClientIdInput],
    ['redirectUri', elements.redirectUriInput],
    ['postLogoutRedirectUri', elements.postLogoutRedirectUriInput],
    ['invalidRedirectUri', elements.invalidRedirectUriInput],
    ['authorizationCode', elements.authorizationCodeInput],
    ['invalidAuthorizationCode', elements.invalidAuthorizationCodeInput],
    ['codeVerifier', elements.codeVerifierInput],
    ['codeChallenge', elements.codeChallengeInput],
    ['interactionId', elements.interactionIdInput],
    ['state', elements.stateInput],
    ['nonce', elements.nonceInput],
    ['userEmail', elements.userEmailInput],
    ['adminUserEmail', elements.adminUserEmailInput],
    ['unknownEmail', elements.unknownEmailInput],
    ['userPassword', elements.userPasswordInput],
    ['wrongPassword', elements.wrongPasswordInput],
    ['newPassword', elements.newPasswordInput],
    ['subject', elements.subjectInput],
    ['verificationToken', elements.verificationTokenInput],
    ['expiredVerificationToken', elements.expiredVerificationTokenInput],
    ['passwordResetToken', elements.passwordResetTokenInput],
    ['expiredPasswordResetToken', elements.expiredPasswordResetTokenInput],
    ['invalidRefreshToken', elements.invalidRefreshTokenInput],
    ['invalidJwt', elements.invalidJwtInput],
    ['csrfToken', elements.csrfTokenInput],
    ['correlationId', elements.correlationIdInput],
  ]
}

function renderEnvironment() {
  getEnvInputEntries().forEach(([key, input]) => {
    input.value = state.env[key] ?? ''
  })
}

function renderEndpointGroups() {
  elements.endpointGroups.innerHTML = ''

  endpointGroups.forEach((group) => {
    const visibleEndpoints = group.endpoints.filter((endpoint) => {
      if (!state.filter) return true
      return `${group.title} ${endpoint.name} ${endpoint.method} ${endpoint.path}`
        .toLowerCase()
        .includes(state.filter)
    })

    if (!visibleEndpoints.length) return

    const section = document.createElement('section')
    section.className = 'endpoint-section'

    const title = document.createElement('h2')
    title.className = 'sidebar-group-title'
    title.textContent = group.title
    section.appendChild(title)

    const list = document.createElement('ul')
    list.className = 'endpoint-list'

    visibleEndpoints.forEach((endpoint) => {
      const item = document.createElement('li')
      item.className = `endpoint-item ${state.endpoint?.id === endpoint.id ? 'active' : ''}`
      item.dataset.endpointId = endpoint.id
      item.innerHTML = `
        <span class="method-tag method-${endpoint.method.toLowerCase()}">${endpoint.method}</span>
        <span class="endpoint-name">${endpoint.name}</span>
      `
      item.addEventListener('click', () => selectEndpoint(endpoint))
      list.appendChild(item)
    })

    section.appendChild(list)
    elements.endpointGroups.appendChild(section)
  })
}

function selectEndpoint(endpoint) {
  state.endpoint = endpoint
  state.selectedEndpointId = endpoint.id
  saveState()
  renderEndpointGroups()

  elements.activeEndpointName.textContent = endpoint.name
  elements.activeEndpointDescription.textContent = endpoint.description || endpoint.path
  elements.methodBadge.textContent = endpoint.method
  elements.methodBadge.className = `method-tag method-${endpoint.method.toLowerCase()}`
  elements.requestUrl.value = endpoint.path
  elements.requestQuery.value = stringifyObject(endpoint.query || {})
  elements.requestPathParams.value = stringifyObject(endpoint.pathParams || {})
  elements.contentTypeSelect.value = endpoint.contentType || 'json'
  elements.requestHeaders.value = stringifyObject(defaultHeaders(endpoint))

  const hasBody = !['GET', 'HEAD'].includes(endpoint.method)
  elements.bodyGroup.hidden = !hasBody
  elements.requestBody.value = stringifyObject(endpoint.body || {})
  elements.authorizeOpenBtn.hidden = !(endpoint.method === 'GET' && endpoint.path === '/authorize')
  clearTransientButtonText()
}

function defaultHeaders(endpoint) {
  const headers = { ...(endpoint.headers || {}) }

  if (endpoint.admin) {
    headers['x-admin-sub'] = '{{adminSub}}'
  }

  if (endpoint.auth) {
    headers.Authorization = 'Bearer {{accessToken}}'
  }

  if (!['GET', 'HEAD'].includes(endpoint.method)) {
    headers['Content-Type'] = endpoint.contentType === 'form'
      ? 'application/x-www-form-urlencoded'
      : 'application/json'
  }

  return headers
}

function stringifyObject(value) {
  return JSON.stringify(value, null, 2)
}

function parseJsonField(element, fieldName) {
  const raw = element.value.trim()
  if (!raw) return {}

  try {
    const parsed = JSON.parse(raw)
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
      throw new Error(`${fieldName} must be a JSON object.`)
    }
    return parsed
  } catch (error) {
    throw new Error(`${fieldName}: ${error.message}`)
  }
}

function resolveTemplate(value) {
  if (typeof value === 'string') {
    return value.replace(/\{\{(\w+)\}\}/g, (_, key) => state.env[key] ?? '')
  }

  if (Array.isArray(value)) {
    return value.map(resolveTemplate)
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, resolveTemplate(nestedValue)]),
    )
  }

  return value
}

function buildRequest() {
  const endpoint = state.endpoint
  if (!endpoint) throw new Error('No endpoint selected.')

  const baseUrl = state.env.baseUrl.replace(/\/$/, '')
  const pathParams = resolveTemplate(parseJsonField(elements.requestPathParams, 'Path params'))
  const queryParams = resolveTemplate(parseJsonField(elements.requestQuery, 'Query params'))
  const headers = resolveTemplate(parseJsonField(elements.requestHeaders, 'Headers'))
  const contentType = elements.contentTypeSelect.value

  let path = elements.requestUrl.value.trim()
  Object.entries(pathParams).forEach(([key, value]) => {
    path = path.replaceAll(`{${key}}`, encodeURIComponent(String(value)))
  })

  const url = new URL(`${baseUrl}${path}`, window.location.origin)
  Object.entries(queryParams).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(key, String(item)))
      return
    }
    url.searchParams.set(key, String(value))
  })

  const options = {
    method: endpoint.method,
    headers,
    credentials: 'include',
  }

  if (!['GET', 'HEAD'].includes(endpoint.method)) {
    const bodyObject = resolveTemplate(parseJsonField(elements.requestBody, 'Body'))
    if (contentType === 'form') {
      options.body = new URLSearchParams(flattenBody(bodyObject)).toString()
      options.headers['Content-Type'] = 'application/x-www-form-urlencoded'
    } else {
      options.body = JSON.stringify(bodyObject)
      options.headers['Content-Type'] = options.headers['Content-Type'] || 'application/json'
    }
  }

  return {
    url: url.toString(),
    displayUrl: `${baseUrl}${path}${url.search}`,
    options,
  }
}

function flattenBody(body) {
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => [
      key,
      Array.isArray(value) || (value && typeof value === 'object') ? JSON.stringify(value) : value,
    ]),
  )
}

async function sendRequest() {
  let request
  try {
    syncEnvFromInputs()
    request = buildRequest()
  } catch (error) {
    renderError(error.message)
    return
  }

  elements.sendBtn.disabled = true
  elements.sendBtn.textContent = 'Sending'
  elements.responseStatusArea.hidden = true
  elements.responseHeaders.textContent = ''
  elements.responseBody.textContent = 'Sending request...'

  const startedAt = performance.now()

  try {
    const response = await fetch(request.url, request.options)
    const duration = Math.round(performance.now() - startedAt)
    const text = await response.text()
    const contentType = response.headers.get('content-type') || ''
    const formattedBody = formatResponseBody(text, contentType)
    const headers = Object.fromEntries(response.headers.entries())

    renderResponse({
      ok: response.ok,
      status: `${response.status} ${response.statusText}`,
      duration,
      size: text.length,
      headers,
      body: formattedBody,
    })

    addHistory({
      endpointName: state.endpoint.name,
      method: state.endpoint.method,
      url: request.displayUrl,
      status: response.status,
      ok: response.ok,
      duration,
      time: new Date().toLocaleTimeString(),
    })
  } catch (error) {
    const duration = Math.round(performance.now() - startedAt)
    renderResponse({
      ok: false,
      status: 'Network Error',
      duration,
      size: 0,
      headers: {},
      body: error.message,
    })

    addHistory({
      endpointName: state.endpoint.name,
      method: state.endpoint.method,
      url: request.displayUrl,
      status: 'ERR',
      ok: false,
      duration,
      time: new Date().toLocaleTimeString(),
    })
  } finally {
    elements.sendBtn.disabled = false
    elements.sendBtn.textContent = 'Send'
  }
}

function syncEnvFromInputs() {
  getEnvInputEntries().forEach(([key, input]) => {
    state.env[key] = input.value
  })
  saveState()
}

function formatResponseBody(text, contentType) {
  if (!text) return 'No response body'

  if (contentType.includes('application/json')) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2)
    } catch {
      return text
    }
  }

  return text
}

function renderResponse(result) {
  elements.responseStatusArea.hidden = false
  elements.statusBadge.textContent = result.status
  elements.statusBadge.className = `status-badge ${result.ok ? 'status-success' : 'status-error'}`
  elements.responseTime.textContent = `${result.duration}ms`
  elements.responseSize.textContent = `${result.size} B`
  elements.responseHeaders.textContent = stringifyObject(result.headers)
  elements.responseBody.textContent = result.body
}

function renderError(message) {
  elements.responseStatusArea.hidden = false
  elements.statusBadge.textContent = 'Invalid Request'
  elements.statusBadge.className = 'status-badge status-error'
  elements.responseTime.textContent = ''
  elements.responseSize.textContent = ''
  elements.responseHeaders.textContent = ''
  elements.responseBody.textContent = message
}

function addHistory(entry) {
  state.history = [entry, ...state.history].slice(0, 20)
  saveState()
  renderHistory()
}

function renderHistory() {
  elements.historyList.innerHTML = ''

  if (!state.history.length) {
    const empty = document.createElement('li')
    empty.className = 'history-empty'
    empty.textContent = 'No requests yet'
    elements.historyList.appendChild(empty)
    return
  }

  state.history.forEach((entry) => {
    const item = document.createElement('li')
    item.className = 'history-item'
    item.innerHTML = `
      <span class="history-status ${entry.ok ? 'status-dot-ok' : 'status-dot-error'}"></span>
      <span class="history-main">
        <strong>${entry.method} ${entry.endpointName}</strong>
        <small>${entry.status} - ${entry.duration}ms - ${entry.time}</small>
      </span>
    `
    item.title = entry.url
    elements.historyList.appendChild(item)
  })
}

function clearHistory() {
  state.history = []
  saveState()
  renderHistory()
}

function openAuthorizeUrl() {
  try {
    syncEnvFromInputs()
    const request = buildRequest()
    window.open(request.url, '_blank', 'noopener,noreferrer')
  } catch (error) {
    renderError(error.message)
  }
}

function resetActiveCase() {
  if (!state.endpoint) return
  selectEndpoint(state.endpoint)
}

async function copyCurl() {
  try {
    syncEnvFromInputs()
    const request = buildRequest()
    const headerParts = Object.entries(request.options.headers || {})
      .map(([key, value]) => `-H ${quoteShell(`${key}: ${value}`)}`)
      .join(' ')
    const bodyPart = request.options.body ? ` --data ${quoteShell(request.options.body)}` : ''
    const curl = `curl -X ${request.options.method} ${headerParts}${bodyPart} ${quoteShell(request.url)}`.replace(/\s+/g, ' ').trim()
    await navigator.clipboard.writeText(curl)
    setButtonFeedback(elements.curlBtn, 'Copied')
  } catch (error) {
    renderError(error.message)
  }
}

async function copyResponse() {
  await navigator.clipboard.writeText(elements.responseBody.textContent)
  setButtonFeedback(elements.copyResponseBtn, 'Copied')
}

function quoteShell(value) {
  return `'${String(value).replaceAll("'", "'\\''")}'`
}

function setButtonFeedback(button, text) {
  const original = button.textContent
  button.textContent = text
  window.setTimeout(() => {
    button.textContent = original
  }, 1200)
}

function clearTransientButtonText() {
  elements.sendBtn.textContent = 'Send'
  elements.curlBtn.textContent = 'Copy cURL'
  elements.copyResponseBtn.textContent = 'Copy Body'
}

function findEndpoint(id) {
  if (!id) return null
  return endpointGroups.flatMap((group) => group.endpoints).find((endpoint) => endpoint.id === id)
}

init()
