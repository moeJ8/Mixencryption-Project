# MixEncryption

**Introduction to Cryptography (CYS533), Üsküdar University, Institute of Science**

Phase II prototype: a full-stack web application that encrypts user payloads in the browser and stores only ciphertext on the server. Cryptography follows the Phase I report (hybrid AES-256-GCM + RSA-2048-OAEP). ChaCha20-Poly1305 is available as an alternate vault pipeline when the browser supports it.

Specification, threat model, metrics, and report notes: [PROJECT.md](./PROJECT.md). Entity-relationship diagram: [docs/erd-mixencryption.svg](./docs/erd-mixencryption.svg).

**Stack:** React (Vite), Express, MongoDB Atlas, Node **24.x** (`engines` in each `package.json`).

**Repository:** https://github.com/moeJ8/Mixencryption-Project

---

## Problem

HTTPS protects data in transit. After TLS terminates, a conventional API still receives and stores plaintext. A database export, compromised host, or curious operator can read that content.

MixEncryption separates **identity** (server) from **payload confidentiality** (client). Express issues sessions (JWT in an HttpOnly cookie, roles `user` and `admin`) and persists **envelopes** only. Hybrid encrypt and decrypt run in the browser via the Web Crypto API; the API never implements `/decrypt`.

| Concern | Enforced on |
|--------|-------------|
| Authentication, RBAC, envelope storage | Server |
| Plaintext, AES session keys, unlocked RSA private key | Browser |

Administrators can manage accounts and read audit logs. They cannot decrypt another user's vault data.

---

## Web hardening

Envelope encryption addresses server-side confidentiality. Standard controls still apply for XSS, CSRF, and injection ([PROJECT.md](./PROJECT.md) §4.1, in-app docs at `/docs` → Threat model).

| Topic | Approach |
|-------|----------|
| CSRF | HttpOnly cookie session; mutating `/api` requests require header `X-MixEncryption-Client: 1` from this client |
| XSS | React text rendering; CSP on static deploy (`client/vercel.json`); `helmet` on the API |
| Injection | Zod request validation, safe vault metadata, ObjectId checks on `:id` routes |
| Auth | bcrypt passwords, generic login errors; rate limits on auth and sensitive account actions (not on vault saves) |

---

## Cryptographic pipeline

Each payload uses a new AES key and IV. The AES key is wrapped with the owner's RSA-2048-OAEP public key. MongoDB stores ciphertext, IV, authentication tag, wrapped key, and metadata. Optional raw DEFLATE may run before AEAD when enabled in Workspace.

```text
Plaintext
  → optional DEFLATE
  → AES-256-GCM or ChaCha20-Poly1305 (ephemeral key, 96-bit IV, 128-bit tag)
  → RSA-OAEP-2048 wrap (session key)
  → envelope in MongoDB

Decrypt (browser, after password unwrap of the private key):
  envelope → RSA unwrap → AEAD verify/decrypt → optional inflate → plaintext
```

GCM or Poly1305 verification must fail on tampered ciphertext. The UI reports a single generic decryption error.

**Algorithms:** AES-256-GCM (NIST SP 800-38D), RSA-2048-OAEP with SHA-256 (RFC 8017), PBKDF2 for password-wrapped private keys, bcrypt for login passwords. PKCS #1 v1.5 encryption is not used for key transport.

**Explicitly out of scope:** custom ciphers, multi-user sharing, forward secrecy (HPKE/ECDH), searchable encryption, replacing TLS, or claiming AES alone mitigates all OWASP classes.

---

## Features

| Module | Behaviour |
|--------|-----------|
| Auth | Register, login, logout; optional Google OAuth; email verification and password reset |
| Keys | RSA-2048 generated in the browser; public key and password-wrapped private blob on the server |
| Workspace | Encrypt text or files (bulk queue, optional DEFLATE); `POST /api/payloads` |
| Vault | List, decrypt, preview, download, and delete own envelopes; tamper demonstration |
| Benchmarks | Hybrid pipeline timing on a size ladder or on vault envelopes (local only) |
| Crypto lab | Symmetric primitive comparison (not used for vault ciphers) |
| Documentation | User guide, API summary, threat model (`/docs`) |
| Admin | User directory, profile editing, global audit log |

**Collections:** `Users`, `Payloads`, `AuditLogs`.

Sign-in is allowed before email verification. Keys, payloads, Workspace, and Vault require a verified address and an account password (including Google users, set via the crypto gate when required).

End-to-end usage (register → encrypt → decrypt) is documented in the app under **Documentation → User guide → Application flow** (`/docs/user-guide`).

---

## Future work (not in this submission)

- Envelope sharing to another user's public key  
- Object storage or GridFS for payloads beyond MongoDB document limits  
- Fixed-block padding after compression (length-leakage teaching note in PROJECT.md)

---

## Prerequisites

- Node 24+
- MongoDB reachable from the API (`MONGO_URI` in `server/.env`)
- SMTP for production mail, or unset in development (links logged by the API; see `server/.env.example`)
- Optional: `GOOGLE_*`, `CLOUDINARY_*`

## Run locally

```bash
cd server
cp .env.example .env   # Windows: copy .env.example .env
npm install
npm run dev
```

```bash
cd client
npm install
npm run dev
```

From the repository root: `npm run dev:server` and `npm run dev:client`.

| | URL |
|---|-----|
| UI | http://localhost:5173 |
| API health | http://localhost:5000/api/health |

Development: the UI calls `/api/*` on port 5173; Vite proxies to Express on port 5000.

## Production layout

| Component | Host | Notes |
|-----------|------|--------|
| Client | Vercel | Root `client`, `npm run build`, output `dist`. Set `VITE_API_URL` to the API origin (no trailing slash). |
| API | Render | Docker from `./Dockerfile` ([render.yaml](./render.yaml)). |
| Database | MongoDB Atlas | `MONGO_URI` on Render |

**Render (API):** `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS` (Vercel URL(s)), `CLIENT_APP_URL`, `NODE_ENV=production`, SMTP vars from `server/.env.example`, optional `GOOGLE_*`, `CLOUDINARY_*`, `GOOGLE_CALLBACK_URL` (defaults to `RENDER_EXTERNAL_URL` + `/api/auth/google/callback`).

**Vercel (client):** root `client`, `VITE_API_URL`, `VITE_APP_URL` (canonical / Open Graph), `client/vercel.json` for SPA rewrites and security headers.

**Google OAuth:** authorized redirect URI must be the API callback on Render, not the Vercel host.

Connect GitHub on Render via Blueprint (`render.yaml`) or a Web Service with Dockerfile `./Dockerfile`, context `.`.

---

Report citations, benchmark formulas, and screenshot checklist: [PROJECT.md](./PROJECT.md).