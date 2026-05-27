# eTroy API Explorer

An OIDC and Admin API testing console for eTroy, built with Vite and Vanilla JS.

## Features
- Premade endpoint cases for discovery, authorization, token, userinfo, admin, and system modules.
- Request builder with path params, query params, headers, JSON body, and form-url-encoded body support.
- Local environment values for client, token, PKCE, user, and admin test data.
- Response viewer with status and timing.
- Light, operations-focused interface with request history.

## How to Run
1. Ensure the backend is running at `http://localhost:3000`.
2. Run `npm install` (if not already done).
3. Run `npm run dev`.
4. Open the displayed URL in your browser.

## Testing Guide

See [API_TESTING_GUIDELINE.md](./API_TESTING_GUIDELINE.md) for the recommended manual testing workflow, pass/fail criteria, and notes for the 87 OIDC/API cases.
