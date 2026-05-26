import './style.css'

const STORAGE_KEY = 'etroy-api-explorer-state'

const endpointGroups = [
  {
    id: 'discovery',
    title: 'OIDC Discovery',
    endpoints: [
      {
        id: 'well-known-openid',
        name: 'OpenID Configuration',
        method: 'GET',
        path: '/.well-known/openid-configuration',
        description: 'Issuer metadata, supported grants, scopes, claims and endpoint URLs.',
      },
      {
        id: 'jwks',
        name: 'JSON Web Key Set',
        method: 'GET',
        path: '/.well-known/jwks.json',
        description: 'Public signing keys used to validate ID token and access token JWTs.',
      },
    ],
  },
  {
    id: 'authorization',
    title: 'Authorization Flow',
    endpoints: [
      {
        id: 'authorize-code',
        name: 'Authorize Code',
        method: 'GET',
        path: '/oidc/authorize',
        description: 'Builds the browser authorization URL for Authorization Code + PKCE.',
        query: {
          response_type: 'code',
          client_id: '{{clientId}}',
          redirect_uri: '{{redirectUri}}',
          scope: 'openid profile email offline_access',
          state: '{{state}}',
          nonce: '{{nonce}}',
          code_challenge: '{{codeChallenge}}',
          code_challenge_method: 'S256',
        },
      },
      {
        id: 'token-code',
        name: 'Token Exchange',
        method: 'POST',
        path: '/oidc/token',
        description: 'Exchanges authorization code for tokens.',
        contentType: 'form',
        body: {
          grant_type: 'authorization_code',
          code: '{{authorizationCode}}',
          redirect_uri: '{{redirectUri}}',
          client_id: '{{clientId}}',
          code_verifier: '{{codeVerifier}}',
        },
      },
      {
        id: 'token-refresh',
        name: 'Refresh Token',
        method: 'POST',
        path: '/oidc/token',
        description: 'Refreshes access token using a refresh token.',
        contentType: 'form',
        body: {
          grant_type: 'refresh_token',
          refresh_token: '{{refreshToken}}',
          client_id: '{{clientId}}',
        },
      },
      {
        id: 'client-credentials',
        name: 'Client Credentials',
        method: 'POST',
        path: '/oidc/token',
        description: 'Machine-to-machine token request for confidential clients.',
        contentType: 'form',
        body: {
          grant_type: 'client_credentials',
          client_id: '{{clientId}}',
          client_secret: '{{clientSecret}}',
          scope: 'api.read',
        },
      },
    ],
  },
  {
    id: 'token-ops',
    title: 'Token Operations',
    endpoints: [
      {
        id: 'userinfo',
        name: 'UserInfo',
        method: 'GET',
        path: '/oidc/userinfo',
        description: 'Returns claims for the current access token.',
        auth: true,
      },
      {
        id: 'introspect',
        name: 'Introspect Token',
        method: 'POST',
        path: '/oidc/introspect',
        description: 'Checks whether an access or refresh token is active.',
        contentType: 'form',
        body: {
          token: '{{accessToken}}',
          token_type_hint: 'access_token',
          client_id: '{{clientId}}',
          client_secret: '{{clientSecret}}',
        },
      },
      {
        id: 'revoke',
        name: 'Revoke Token',
        method: 'POST',
        path: '/oidc/revoke',
        description: 'Revokes access or refresh token.',
        contentType: 'form',
        body: {
          token: '{{refreshToken}}',
          token_type_hint: 'refresh_token',
          client_id: '{{clientId}}',
          client_secret: '{{clientSecret}}',
        },
      },
      {
        id: 'logout',
        name: 'RP Logout',
        method: 'GET',
        path: '/oidc/logout',
        description: 'Builds relying-party initiated logout URL.',
        query: {
          id_token_hint: '{{idToken}}',
          post_logout_redirect_uri: '{{postLogoutRedirectUri}}',
          state: '{{state}}',
        },
      },
    ],
  },
  {
    id: 'admin-clients',
    title: 'Admin Clients',
    endpoints: [
      {
        id: 'list-clients',
        name: 'List Clients',
        method: 'GET',
        path: '/admin/clients',
        description: 'Lists registered OIDC clients.',
        admin: true,
      },
      {
        id: 'create-client',
        name: 'Create Client',
        method: 'POST',
        path: '/admin/clients',
        description: 'Creates an OIDC client registration.',
        admin: true,
        body: {
          clientId: '{{clientId}}',
          name: 'eTroy Web Portal',
          redirectUris: ['{{redirectUri}}'],
          postLogoutRedirectUris: ['{{postLogoutRedirectUri}}'],
          allowedScopes: ['openid', 'profile', 'email', 'offline_access'],
          grantTypes: ['authorization_code', 'refresh_token'],
          tokenEndpointAuthMethod: 'client_secret_post',
        },
      },
      {
        id: 'get-client',
        name: 'Get Client',
        method: 'GET',
        path: '/admin/clients/{clientId}',
        description: 'Reads one OIDC client by clientId.',
        admin: true,
        pathParams: {
          clientId: '{{clientId}}',
        },
      },
      {
        id: 'update-client',
        name: 'Update Client',
        method: 'PUT',
        path: '/admin/clients/{clientId}',
        description: 'Updates redirect URIs, scopes and grant settings.',
        admin: true,
        pathParams: {
          clientId: '{{clientId}}',
        },
        body: {
          name: 'eTroy Web Portal',
          redirectUris: ['{{redirectUri}}'],
          postLogoutRedirectUris: ['{{postLogoutRedirectUri}}'],
          allowedScopes: ['openid', 'profile', 'email', 'offline_access'],
          grantTypes: ['authorization_code', 'refresh_token'],
        },
      },
      {
        id: 'rotate-secret',
        name: 'Rotate Client Secret',
        method: 'POST',
        path: '/admin/clients/{clientId}/rotate-secret',
        description: 'Rotates confidential client secret.',
        admin: true,
        pathParams: {
          clientId: '{{clientId}}',
        },
      },
      {
        id: 'delete-client',
        name: 'Delete Client',
        method: 'DELETE',
        path: '/admin/clients/{clientId}',
        description: 'Deletes one OIDC client registration.',
        admin: true,
        pathParams: {
          clientId: '{{clientId}}',
        },
      },
    ],
  },
  {
    id: 'admin-users',
    title: 'Admin Users',
    endpoints: [
      {
        id: 'create-user',
        name: 'Create User',
        method: 'POST',
        path: '/admin/users',
        description: 'Creates a local user for login and claims testing.',
        admin: true,
        body: {
          email: '{{userEmail}}',
          password: '{{userPassword}}',
          name: 'API Explorer User',
          emailVerified: true,
        },
      },
      {
        id: 'get-user',
        name: 'Get User',
        method: 'GET',
        path: '/admin/users/{sub}',
        description: 'Reads a user by subject identifier.',
        admin: true,
        pathParams: {
          sub: '{{subject}}',
        },
      },
      {
        id: 'disable-user',
        name: 'Disable User',
        method: 'POST',
        path: '/admin/users/{sub}/disable',
        description: 'Disables login for a user.',
        admin: true,
        pathParams: {
          sub: '{{subject}}',
        },
      },
      {
        id: 'enable-user',
        name: 'Enable User',
        method: 'POST',
        path: '/admin/users/{sub}/enable',
        description: 'Enables login for a user.',
        admin: true,
        pathParams: {
          sub: '{{subject}}',
        },
      },
    ],
  },
  {
    id: 'system',
    title: 'System',
    endpoints: [
      {
        id: 'health',
        name: 'Health Check',
        method: 'GET',
        path: '/health',
        description: 'Checks service liveness.',
      },
      {
        id: 'ready',
        name: 'Readiness Check',
        method: 'GET',
        path: '/ready',
        description: 'Checks dependencies required to serve traffic.',
      },
    ],
  },
]

const defaultEnv = {
  baseUrl: '/api',
  adminSub: 'admin-123',
  accessToken: '',
  idToken: '',
  refreshToken: '',
  clientId: 'etroy-web',
  clientSecret: '',
  redirectUri: 'http://localhost:5173/callback',
  postLogoutRedirectUri: 'http://localhost:5173/logout/callback',
  authorizationCode: '',
  codeVerifier: 'change-me-code-verifier',
  codeChallenge: 'change-me-code-challenge',
  state: 'api-explorer-state',
  nonce: 'api-explorer-nonce',
  userEmail: 'user@example.com',
  userPassword: 'Password123!',
  subject: 'user-sub',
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
    'redirectUriInput',
    'postLogoutRedirectUriInput',
    'authorizationCodeInput',
    'codeVerifierInput',
    'codeChallengeInput',
    'stateInput',
    'nonceInput',
    'userEmailInput',
    'userPasswordInput',
    'subjectInput',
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
    ['redirectUri', elements.redirectUriInput],
    ['postLogoutRedirectUri', elements.postLogoutRedirectUriInput],
    ['authorizationCode', elements.authorizationCodeInput],
    ['codeVerifier', elements.codeVerifierInput],
    ['codeChallenge', elements.codeChallengeInput],
    ['state', elements.stateInput],
    ['nonce', elements.nonceInput],
    ['userEmail', elements.userEmailInput],
    ['userPassword', elements.userPasswordInput],
    ['subject', elements.subjectInput],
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
  elements.authorizeOpenBtn.hidden = endpoint.id !== 'authorize-code' && endpoint.id !== 'logout'
  clearTransientButtonText()
}

function defaultHeaders(endpoint) {
  const headers = {}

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
