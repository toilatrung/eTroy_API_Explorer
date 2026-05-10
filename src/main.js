import './style.css'

const endpoints = {
  admin: [
    { name: 'List Clients', method: 'GET', path: '/admin/clients', body: null },
    { name: 'Create Client', method: 'POST', path: '/admin/clients', body: { clientId: 'new-client', name: 'New Client' } },
    { name: 'Get Client', method: 'GET', path: '/admin/clients/{clientId}', body: null },
    { name: 'Rotate Secret', method: 'POST', path: '/admin/clients/{clientId}/rotate-secret', body: null },
    { name: 'Create User', method: 'POST', path: '/admin/users', body: { email: 'user@example.com', password: 'password123' } },
    { name: 'Get User', method: 'GET', path: '/admin/users/{sub}', body: null },
    { name: 'Disable User', method: 'POST', path: '/admin/users/{sub}/disable', body: null },
  ],
  oidc: [
    { name: 'JWKS', method: 'GET', path: '/.well-known/jwks.json', body: null },
    { name: 'Token Exchange', method: 'POST', path: '/oidc/token', body: { grant_type: 'authorization_code', code: '...', client_id: '...' } },
    { name: 'Introspect', method: 'POST', path: '/oidc/introspect', body: { token: '...' } },
    { name: 'Revoke', method: 'POST', path: '/oidc/revoke', body: { token: '...' } },
    { name: 'Logout', method: 'POST', path: '/oidc/logout', body: { client_id: '...' } },
  ],
  system: [
    { name: 'Health Check', method: 'GET', path: '/health', body: null },
  ]
}

let activeEndpoint = null;

function init() {
  renderEndpoints();
  setupEventListeners();
  
  // Select first endpoint by default
  selectEndpoint(endpoints.admin[0]);
}

function renderEndpoints() {
  const categories = ['admin', 'oidc', 'system'];
  categories.forEach(cat => {
    const container = document.getElementById(`${cat}Endpoints`);
    container.innerHTML = '';
    
    endpoints[cat].forEach(ep => {
      const li = document.createElement('li');
      li.className = 'endpoint-item';
      li.innerHTML = `
        <span class="method-tag method-${ep.method.toLowerCase()}">${ep.method}</span>
        <span>${ep.name}</span>
      `;
      li.onclick = () => selectEndpoint(ep);
      container.appendChild(li);
      ep.element = li;
    });
  });
}

function selectEndpoint(ep) {
  // Update UI state
  document.querySelectorAll('.endpoint-item').forEach(el => el.classList.remove('active'));
  ep.element.classList.add('active');
  
  activeEndpoint = ep;
  
  document.getElementById('activeEndpointName').textContent = ep.name;
  document.getElementById('methodBadge').textContent = ep.method;
  document.getElementById('methodBadge').className = `method-tag method-${ep.method.toLowerCase()}`;
  document.getElementById('requestUrl').value = ep.path;
  
  if (ep.body) {
    document.getElementById('requestBody').value = JSON.stringify(ep.body, null, 2);
    document.getElementById('bodyGroup').style.display = 'flex';
  } else {
    document.getElementById('bodyGroup').style.display = ep.method === 'GET' ? 'none' : 'flex';
    document.getElementById('requestBody').value = '{}';
  }
}

async function sendRequest() {
  const baseUrl = document.getElementById('baseUrlInput').value.replace(/\/$/, '');
  const path = document.getElementById('requestUrl').value;
  const method = activeEndpoint ? activeEndpoint.method : 'GET';
  
  let headers = {};
  try {
    headers = JSON.parse(document.getElementById('requestHeaders').value);
  } catch (e) {
    alert('Invalid Headers JSON');
    return;
  }
  
  let body = null;
  if (method !== 'GET') {
    try {
      body = document.getElementById('requestBody').value;
      JSON.parse(body); // Validate
    } catch (e) {
      alert('Invalid Body JSON');
      return;
    }
  }

  const responseBodyEl = document.getElementById('responseBody');
  const statusArea = document.getElementById('responseStatusArea');
  const statusBadge = document.getElementById('statusBadge');
  const responseTimeEl = document.getElementById('responseTime');

  responseBodyEl.textContent = 'Sending request...';
  statusArea.style.display = 'none';

  const startTime = performance.now();
  
  try {
    const options = {
      method,
      headers,
    };
    
    if (body && method !== 'GET') {
      options.body = body;
    }

    const response = await fetch(`${baseUrl}${path}`, options);
    const endTime = performance.now();
    const duration = Math.round(endTime - startTime);

    const data = await response.json().catch(() => null);
    
    statusArea.style.display = 'flex';
    statusBadge.textContent = `${response.status} ${response.statusText}`;
    statusBadge.className = `status-badge ${response.ok ? 'status-success' : 'status-error'}`;
    responseTimeEl.textContent = `${duration}ms`;
    
    responseBodyEl.textContent = data ? JSON.stringify(data, null, 2) : 'No JSON response';
  } catch (error) {
    const endTime = performance.now();
    statusArea.style.display = 'flex';
    statusBadge.textContent = 'Error';
    statusBadge.className = 'status-badge status-error';
    responseTimeEl.textContent = `${Math.round(endTime - startTime)}ms`;
    responseBodyEl.textContent = `Fetch Error: ${error.message}`;
  }
}

function setupEventListeners() {
  document.getElementById('sendBtn').onclick = sendRequest;
}

init();
