/** User-facing documentation for /docs/:sectionSlug */

export const DOC_SECTION_CONTENT = {
  overview: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption is a web application for protecting personal data with hybrid encryption at the application layer. Your messages and files are encrypted in the browser before they are sent to the server. The server stores ciphertext and metadata only, not your plaintext or your RSA private key.',
      },
      {
        type: 'paragraph',
        text: 'The design combines AES-256-GCM for bulk data with RSA-2048-OAEP to protect each file’s session key. MixEncryption uses standard algorithms through the Web Crypto API; it does not introduce a custom cipher.',
      },
      { type: 'heading', level: 3, text: 'Capabilities' },
      {
        type: 'list',
        items: [
          'Create an account, sign in with email and password or Google (when enabled on the server)',
          'Verify your email, reset your password, and manage your profile and photo',
          'Review security activity on your account',
          'Encrypt text or files in Workspace and open them in Vault on your device only',
          'Run hybrid Benchmarks on a fixed size ladder or on envelopes already in your Vault',
          'Compare algorithms in the public Crypto lab (separate from vault ciphers)',
          'Switch light or dark theme presets from the header (circular reveal in Chromium browsers)',
          'Administrators can manage users, view profiles, and read the global audit log',
          'Open Pages in this documentation for a guide to every screen and URL in the app',
        ],
      },
      { type: 'heading', level: 3, text: 'Encryption workspace' },
      {
        type: 'paragraph',
        text: 'Workspace encrypts in your browser, then saves opaque envelopes to MongoDB. Vault lists your envelopes, decrypts locally, and supports bulk download. Benchmarks and Crypto lab measure performance; they do not change how Vault stores your data. Verified email and an account password (for key unlock) are required.',
      },
      { type: 'heading', level: 3, text: 'Using the application' },
      {
        type: 'paragraph',
        text: 'For a step-by-step path from registration through encrypt and decrypt, open User guide in the sidebar and read Application flow. Authentication explains guests and roles; Pages lists every URL.',
      },
      {
        type: 'callout',
        variant: 'info',
        title: 'Technology stack',
        text: 'React single-page app, Express API, MongoDB database, Node.js runtime. The browser uses HTTPS and HttpOnly session cookies for authentication.',
      },
      {
        type: 'paragraph',
        text: 'Standard web controls (CSRF header, input validation, CSP on deploy) are documented under Threat model and Authentication. They complement envelope encryption; they do not replace it.',
      },
    ],
  },

  architecture: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption separates who you are from what you encrypt. The server decides who is signed in and which envelopes they may download. Your browser holds plaintext, AES session keys, and your unlocked private key while you work.',
      },
      { type: 'heading', level: 3, text: 'In the browser' },
      {
        type: 'list',
        items: [
          'Sign in, manage profile, and use Workspace to prepare data for encryption',
          'Generate or unlock your RSA key pair with your account password',
          'Choose hybrid pipeline: AES-256-GCM + RSA-OAEP (default) or ChaCha20-Poly1305 + RSA-OAEP when supported',
          'Run AEAD encryption and RSA key wrapping before any upload',
          'Decrypt envelopes in Vault; plaintext stays in memory until you clear results or leave',
        ],
      },
      { type: 'heading', level: 3, text: 'On the server' },
      {
        type: 'list',
        items: [
          'Accounts, roles, sessions, and audit logging',
          'Your public key and password-wrapped private key (never the raw private key)',
          'Encrypted envelopes tied to your user id',
          'No service that decrypts user payloads for admins or operators',
          'Request validation with Zod (names, base64 envelope fields, file metadata, login fields)',
          'CSRF guard: POST, PATCH, PUT, and DELETE under /api require X-MixEncryption-Client: 1',
          'helmet HTTP headers, CORS allowlist, and Mongoose queries keyed by validated ids (no raw query injection)',
        ],
      },
      { type: 'heading', level: 3, text: 'Production topology' },
      {
        type: 'paragraph',
        text: 'The reference deployment splits the React UI and the Express API across two HTTPS origins. MongoDB Atlas holds users, envelopes, and audit data. Local development uses Vite with a proxy to the API on port 5000 instead of Docker.',
      },
      {
        type: 'table',
        headers: ['Piece', 'How it runs'],
        rows: [
          ['Web app (client/)', 'Static build from Vite, hosted on Vercel. VITE_API_URL points at the API origin.'],
          ['API (server/)', 'Node 24 Express app packaged in the repository Dockerfile and run on Render (see render.yaml Blueprint). Render builds the image in the cloud; Docker Desktop on your laptop is optional.'],
          ['Database', 'MongoDB Atlas; MONGO_URI on the API service only.'],
        ],
      },
      {
        type: 'list',
        items: [
          'Dockerfile copies server/package.json, runs npm ci --omit=dev, then copies server/ and starts node server.js. Payload encrypt and decrypt are not in the container; only auth, keys metadata, and envelope storage run there.',
          'CORS_ORIGINS and CLIENT_APP_URL must match the Vercel URL so session cookies and X-MixEncryption-Client work cross-origin.',
          'Full env variable lists and GitHub connect steps are in the repository README.md (Production layout).',
        ],
      },
      { type: 'heading', level: 3, text: 'Typical encrypt and decrypt flow' },
      {
        type: 'code',
        text: 'Encrypt: plaintext → (optional compress) → AES-GCM → RSA wrap → upload envelope\nDecrypt: download envelope → RSA unwrap → AES-GCM → plaintext',
      },
      { type: 'heading', level: 3, text: 'Stored data' },
      {
        type: 'table',
        headers: ['Area', 'Contents'],
        rows: [
          ['Users', 'Account details, role, verification status, key material references, optional profile photo URL'],
          ['Payloads', 'Your encrypted envelopes (ciphertext, IV, auth tag, wrapped key, file metadata)'],
          ['Audit log', 'Sign-in, account changes, encryption events, and admin actions'],
        ],
      },
      { type: 'heading', level: 3, text: 'Source layout (repository)' },
      {
        type: 'list',
        items: [
          'client/src/utils/crypto/: envelope build/open, AES-GCM, ChaCha20-Poly1305, RSA, pipelines',
          'client/src/pages/WorkspacePage.jsx and components/workspace/: input, dropzone, format modal',
          'client/src/pages/VaultPage.jsx and components/vault/: bulk decrypt/delete modals, result cards',
          'client/src/constants/vaultFiles.js: allowed MIME types, size cap, category filters',
          'client/src/utils/crypto/hybridBenchmarks.js: hybrid pipeline benchmark ladder for /benchmarks',
          'client/src/pages/BenchmarksPage.jsx and components/benchmarks/: setup, charts, results',
          'client/src/context/ThemeTransitionContext.jsx: preset change circular reveal (View Transitions API)',
        ],
      },
      { type: 'heading', level: 3, text: 'App shell' },
      {
        type: 'list',
        items: [
          'Header: primary navigation, theme preset menu, user menu (profile, sign out), admin Dashboard link when role is admin',
          'Footer: project links and API connection hint in development',
          'Documentation route (/docs) uses a sidebar layout independent of encryption features',
        ],
      },
    ],
  },

  cryptography: {
    blocks: [
      {
        type: 'paragraph',
        text: 'Hybrid encryption uses a fast symmetric cipher for files and messages and asymmetric encryption only for the small AES key that protects each payload. That pattern matches common secure messaging and file tools.',
      },
      { type: 'heading', level: 3, text: 'Algorithms' },
      {
        type: 'table',
        headers: ['Algorithm', 'Use in MixEncryption'],
        rows: [
          ['AES-256-GCM', 'Default vault bulk cipher (hybrid-aes-gcm-rsa pipeline)'],
          ['ChaCha20-Poly1305', 'Optional vault bulk cipher (hybrid-chacha-rsa pipeline) when Web Crypto supports it'],
          ['RSA-2048-OAEP (SHA-256)', 'Wraps each ephemeral session key with your public key'],
          ['PBKDF2', 'Derives keys to protect your RSA private key at rest on the server'],
          ['bcrypt', 'Hashes your login password'],
        ],
      },
      {
        type: 'paragraph',
        text: 'Each envelope stores a pipeline id so Vault decrypts with the same AEAD that was used at encrypt time. Additional authenticated data (AAD) binds owner id, file name, and size; tampering fails verification.',
      },
      { type: 'heading', level: 3, text: 'Envelope contents' },
      {
        type: 'list',
        items: [
          'Ciphertext, initialization vector, and GCM authentication tag',
          'RSA-wrapped AES session key',
          'Metadata such as file name, type, and sizes (not the plaintext itself)',
        ],
      },
      {
        type: 'paragraph',
        text: 'If ciphertext or metadata is altered in storage, decryption fails and you see a generic decryption error. Distinct error messages are avoided so attackers cannot probe the system.',
      },
    ],
  },

  authentication: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption uses server-side sessions backed by a signed token. Your password never travels or rests on the server in clear text. The web app does not store session secrets in browser storage where page scripts could read them.',
      },
      { type: 'heading', level: 3, text: 'Authentication flow' },
      {
        type: 'code',
        text: 'Register → (optional) verify email via one-time link token → Sign in\n→ Server checks password hash → Session cookie set in browser\n→ Each API request sends cookie → Server validates token and role\n→ Sign out clears the cookie',
      },
      {
        type: 'paragraph',
        text: 'With Google sign-in enabled, you authorize Google, return to MixEncryption, and receive the same kind of session cookie if the account links successfully. Local password is not required for Google-only accounts.',
      },
      { type: 'heading', level: 3, text: 'Password storage' },
      {
        type: 'list',
        items: [
          'Passwords are hashed with bcrypt before they are saved. The database stores the hash only, not your password.',
          'Login compares your entry to that hash. Wrong email or password returns one generic message so outsiders cannot guess which field failed.',
          'Password reset uses a short-lived token sent to your email; choosing a new password replaces the old hash.',
        ],
      },
      { type: 'heading', level: 3, text: 'How the session is secured' },
      {
        type: 'list',
        items: [
          'After sign-in, the API issues a signed JSON Web Token placed in an HttpOnly cookie. JavaScript on the page cannot read it, which reduces theft via cross-site scripting.',
          'The cookie is marked Secure in production so it is sent only over HTTPS.',
          'SameSite settings limit when the browser attaches the cookie on cross-site requests (stricter in production for split UI and API hosts).',
          'The token expires after seven days; signing out removes the cookie immediately.',
          'Protected routes reject missing, expired, or tampered tokens. Admin routes additionally require the admin role from the token, not from the client UI.',
        ],
      },
      { type: 'heading', level: 3, text: 'CSRF and the API client header' },
      {
        type: 'paragraph',
        text: 'The web app stores your session in an HttpOnly cookie, so the API must block cross-site form posts that trick your browser into mutating data while you are signed in.',
      },
      {
        type: 'list',
        items: [
          'Every POST, PATCH, PUT, and DELETE under /api (except routes registered before the guard) requires the header X-MixEncryption-Client: 1',
          'The React app sets this header on all axios calls in client/src/utils/api.js; simple HTML forms on other sites cannot set it',
          'Foreign origins also fail CORS preflight unless they are listed in CORS_ORIGINS on the API',
          'GET and HEAD stay usable without the header (health check, OAuth redirects, listing envelopes)',
        ],
      },
      { type: 'heading', level: 3, text: 'Registration and sign-in' },
      {
        type: 'list',
        items: [
          'Choose a display name, username (at least four characters), email, and a strong password',
          'Sign in with email or username plus password',
          'Use Google when your administrator has connected OAuth',
          'Repeated failed attempts may be temporarily rate limited',
        ],
      },
      { type: 'heading', level: 3, text: 'Email verification' },
      {
        type: 'list',
        items: [
          'Registration sends a one-time verification link to your inbox. The link contains a random token; only a hash of that token is stored on the server, and the token expires after a limited time.',
          'Open the link or paste it on the verify email page. A successful check marks your address verified and clears the token so it cannot be reused.',
          'Resend generates a fresh token and invalidates the previous link. You can resend from check email or your profile.',
          'You may sign in before verifying. Your profile shows Verified or Unverified. Sensitive actions such as encryption keys and vault access require a verified email when those features are enabled on the server.',
        ],
      },
      { type: 'heading', level: 3, text: 'Password reset and change' },
      {
        type: 'list',
        items: [
          'Forgot password: email link sets a new login password. If you have Vault keys, the reset page offers re-wrap using your previous password so RSA wrap matches the new login password.',
          'Profile → Edit account → Change password: current + new password; server and client re-wrap keys without email.',
          'Reset tokens and verification tokens are stored hashed on the server and expire.',
        ],
      },
      { type: 'heading', level: 3, text: 'Guest flow' },
      {
        type: 'paragraph',
        text: 'Visitors who are not signed in can browse the home page, documentation, and Crypto lab without an account.',
      },
      {
        type: 'list',
        items: [
          'Login and register are for guests only. If you already have a session, those pages send you back to the home page.',
          'Check email, verify email, forgot password, and reset password stay available while signed in or out so links from email always work.',
          'Workspace, Vault, Benchmarks, and Profile require sign-in. If you open them as a guest, you are sent to login and can return after authenticating.',
        ],
      },
      { type: 'heading', level: 3, text: 'Access restrictions' },
      {
        type: 'table',
        headers: ['Who', 'Can access'],
        rows: [
          ['Guest', 'Home, docs, lab, and auth pages (login, register, email and password recovery)'],
          ['Signed-in user', 'Profile, Workspace, Vault, Benchmarks, and own activity'],
          ['Unverified email', 'Same as signed-in user for account pages; encryption-related API calls are refused until email is verified'],
          ['Admin', 'Everything a user can, plus Dashboard and other users profile pages (not their decrypted vault data)'],
          ['Non-admin', 'Cannot open Dashboard or another users profile URL (redirected to own profile)'],
        ],
      },
      { type: 'heading', level: 3, text: 'Roles' },
      {
        type: 'list',
        items: [
          'User: profile, Workspace, Vault, and Benchmarks for your own data',
          'Admin: user directory, audit log, and read-only view of other users profiles without access to their decrypted content',
        ],
      },
    ],
  },

  'user-guide': {
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'Screen reference',
        text: 'For a catalog of every route (URL, who can open it, and what it does), see the Pages section in this documentation sidebar.',
      },
      { type: 'heading', level: 3, text: 'Application flow' },
      {
        type: 'paragraph',
        text: 'MixEncryption is built around one loop: prepare plaintext on your device, encrypt in Workspace, store an envelope on the server, then decrypt in Vault when you need the content again. Benchmarks and Crypto lab are optional; they do not change stored vault data.',
      },
      {
        type: 'code',
        text: 'Register / sign in → verify email → unlock keys (Workspace gate)\n  → Workspace: encrypt → envelope on server\n  → Vault: download envelope → decrypt locally → preview or save file',
      },
      { type: 'heading', level: 4, text: 'First-time path (email and password account)' },
      {
        type: 'list',
        ordered: true,
        items: [
          'Create an account from the header or Home. Use a strong password; the same password later unwraps your RSA private key.',
          'Open the verification link from your email (or resend from Check email / Profile). Encryption routes stay blocked until the address is verified.',
          'Sign in if needed. Protected pages you tried earlier (Workspace, Vault, etc.) open after login via the redirect you started from.',
          'Open Workspace from the header. The crypto access gate asks for your account password to unlock or generate RSA-2048 keys; keys are registered with POST /api/keys on first success.',
          'In Workspace, choose Text or File upload. Set a unique file name, pick a vault pipeline (AES-GCM or ChaCha when supported), optional DEFLATE, then Encrypt. Plaintext never leaves the browser unencrypted; only the envelope is uploaded.',
          'Open Vault. Unlock keys if the session expired. Select one or more rows and Decrypt. Use preview, Download, or bulk actions. Delete removes server copies only; you already hold ciphertext until then.',
          'Optional: Profile for photo, password change (re-wraps keys), and activity log; Benchmarks for timing tables; Documentation for reference.',
        ],
      },
      { type: 'heading', level: 4, text: 'Google sign-in' },
      {
        type: 'list',
        items: [
          'Sign in with Google when the server has OAuth configured. You receive the same session cookie as a local account.',
          'You may not have an account password yet. Workspace or Vault shows the crypto gate with a path to set a password (Profile or inline prompt) before keys can be wrapped consistently.',
          'After password and verification requirements are met, follow the same Workspace → Vault loop as above.',
        ],
      },
      { type: 'heading', level: 4, text: 'Guest (no account)' },
      {
        type: 'list',
        items: [
          'Browse Home, Documentation, and Crypto lab without signing in.',
          'Register or sign in to reach Workspace, Vault, Benchmarks, or Profile.',
          'Crypto lab exercises symmetric algorithms only; it does not create vault envelopes.',
        ],
      },
      { type: 'heading', level: 4, text: 'Administrator' },
      {
        type: 'list',
        items: [
          'Use Dashboard for the user list, edit or delete accounts, upload avatars, and read the global audit log.',
          'Open another user’s profile from the dashboard for read-only account fields. Decrypting their vault still requires their password and private key in their browser; admin has no decrypt API.',
        ],
      },
      { type: 'heading', level: 4, text: 'Where plaintext exists' },
      {
        type: 'paragraph',
        text: 'Plaintext and an unlocked private key exist only in your browser during encrypt, decrypt, or benchmark runs. Signing out or closing the tab does not erase server envelopes, but you must unlock keys again on the next visit. Clear decrypted results in Vault when you finish on a shared machine.',
      },
      { type: 'heading', level: 3, text: 'Profile' },
      {
        type: 'list',
        items: [
          'Open Profile from the user menu for photo, sign-in method, account password status, crypto keys, and how many envelopes are in your Vault',
          'Upload a photo (JPEG, PNG, or WebP, up to 2 MB) when photo storage is enabled',
          'Edit account for name, username, email, and password (current plus new with confirm); photo on the avatar',
          'Encryption setup hints and links to Workspace when password or keys are missing',
          'Paginated security activity (auth, keys, encrypt, decrypt, photo changes)',
        ],
      },
      { type: 'heading', level: 3, text: 'Crypto gate checklist' },
      {
        type: 'paragraph',
        text: 'Workspace, Vault, and Benchmarks share the same prerequisites: verified email, an account password (including Google users when required), and a successful unlock at the crypto access gate. See Application flow above for the full sequence.',
      },
      { type: 'heading', level: 3, text: 'Workspace' },
      {
        type: 'paragraph',
        text: 'Prepare plaintext on your device, encrypt with a hybrid pipeline, then POST an envelope. The server never receives your session key or private key.',
      },
      {
        type: 'list',
        items: [
          'Input type: Text note (textarea) or File upload',
          'File upload: drag-and-drop or browse; filters All types, Documents, Media, Code and data',
          'Allowed formats: open Allowed formats for the full list (PDF, Office, media, code extensions). Archives (ZIP, etc.) are not supported',
          'Max file size: 12 MiB plaintext (MongoDB document limit)',
          'Vault pipeline: Hybrid AES-GCM + RSA-OAEP (default) or Hybrid ChaCha + RSA when your browser supports ChaCha20-Poly1305',
          'DEFLATE: optional checkbox to run raw deflate before AEAD; Vault decrypt inflates when metadata.compressedSize is set',
          'Bulk upload: queue up to 24 files (12 MiB each, plaintext); one encrypt modal with progress for single or batch jobs',
          'File name (metadata): must be unique per user; duplicates are blocked before encrypt and return HTTP 409 from the API',
          'Encrypt: pipeline status steps, results list with preview; Download JSON saves the POST /api/payloads body as a .envelope.json file per item',
        ],
      },
      { type: 'heading', level: 3, text: 'Vault' },
      {
        type: 'paragraph',
        text: 'Browse envelopes you own. Decrypt and delete run only in the browser after your private key is unlocked.',
      },
      {
        type: 'list',
        items: [
          'Table columns: # (list position), name, type, pipeline, size, created',
          'Select rows with checkboxes or row click; Select all in the header',
          'Decrypt selected: progress modal (percent, throughput for bulk), then Decrypted results grid with preview and Download per file',
          'Previews: text and code in a textarea; images, video, and audio inline when the browser allows; PDF and Office files are download-only',
          'Delete selected: type-to-confirm (delete envelope N for one item; delete X envelopes or delete all envelopes), then delete progress modal',
          'Bit-flip tamper demo: one selected row only; flips one ciphertext byte locally to show AEAD rejection (server copy unchanged)',
          'Clear results: drops decrypted bytes from memory in the UI',
        ],
      },
      { type: 'heading', level: 3, text: 'Home' },
      {
        type: 'list',
        items: [
          'Guests: short product summary and links to register or sign in',
          'Signed in: account snapshot, optional /api/health check, links to Workspace and Profile',
        ],
      },
      { type: 'heading', level: 3, text: 'Appearance (header theme menu)' },
      {
        type: 'list',
        items: [
          'Open the palette control in the header to pick Light or Dark mode tabs, then a preset (Slate Console, Carbon, Obsidian, Velvet Plum, and light variants)',
          'Choice is saved in the browser and applies CSS variables across the app',
          'In Chromium browsers, changing preset plays a circular reveal from the theme button (respects reduced motion)',
          'Charts on Benchmarks and Crypto lab re-read theme tokens when presets change',
        ],
      },
      { type: 'heading', level: 3, text: 'Benchmarks (/benchmarks)' },
      {
        type: 'paragraph',
        text: 'Signed-in evaluation console for the same hybrid path as Workspace and Vault: buildEnvelope plus openEnvelopeToBytes in the browser. Requires unlocked RSA keys (Crypto access gate). Nothing is uploaded; Vault rows are never modified.',
      },
      { type: 'heading', level: 4, text: 'Why two modes' },
      {
        type: 'list',
        items: [
          'Payload ladder: fixed sizes (1 KB through 5 MB) on random bytes. You choose the vault pipeline. Use this for comparable report tables across machines.',
          'Vault envelopes: select up to 12 of your saved envelopes. Pipeline and plaintext size come from each file. Use this to time real content you encrypted in Workspace.',
        ],
      },
      { type: 'heading', level: 4, text: 'Run setup' },
      {
        type: 'list',
        items: [
          'Benchmark mode toggle: Payload ladder vs Vault envelopes',
          'Ladder: vault pipeline select and checkbox list of standard sizes (All / None shortcuts)',
          'Vault: checklist of file name, size, and pipeline per envelope; empty Vault links to Workspace',
          'Vault mode: each item is fetched once, decrypted to plaintext in memory, then re-encrypted for timing (stored ciphertext is never rewritten)',
          'ChaCha envelopes run when your browser supports ChaCha20-Poly1305; otherwise those rows are skipped with a clear message',
          'Run benchmark opens a striped progress modal (same style as Vault bulk decrypt)',
        ],
      },
      { type: 'heading', level: 4, text: 'Results' },
      {
        type: 'list',
        items: [
          'Summary cards: pipeline (or Mixed), peak throughput, longest round-trip, mean R size',
          'Charts: segment latency (encrypt vs decrypt stacks), total round-trip T total, size overhead R size',
          'Detailed table: per file or per ladder size with encrypt bulk, RSA wrap, decrypt unwrap, decrypt bulk, and sample count',
        ],
      },
      { type: 'heading', level: 4, text: 'Metrics (table columns)' },
      {
        type: 'table',
        headers: ['Column', 'Meaning'],
        rows: [
          ['T total', 'Median time for one full encrypt plus decrypt round-trip'],
          ['Throughput', 'Plaintext size divided by T total (MB/s)'],
          ['R size', 'Stored envelope JSON length divided by plaintext bytes (about 1.33× typical)'],
          ['Enc bulk / Dec bulk', 'Median AEAD encrypt or decrypt segment'],
          ['Enc RSA wrap / Dec RSA unwrap', 'Median RSA-OAEP segment (small, nearly size-independent)'],
          ['Rounds', 'Timed samples after warmup (8 up to 1 MiB, 3 for 5 MB ladder; vault uses size of that file)'],
        ],
      },
      {
        type: 'callout',
        variant: 'info',
        title: 'Compression segment',
        text: 'Ladder mode includes a DEFLATE segment when the compress toggle is on. Vault mode re-benchmarks with compression only if metadata.compressedSize is set on that envelope.',
      },
      { type: 'heading', level: 3, text: 'Crypto lab (/lab)' },
      {
        type: 'paragraph',
        text: 'Public page. Compares symmetric primitives on your message or random sizes. Does not use RSA vault pipelines or save envelopes.',
      },
      {
        type: 'list',
        items: [
          'Live algorithm runs with median timing and optional saved run log',
          'Multi-select compare charts for runs on the same input',
          'Throughput mode on fixed payload sizes for coursework tables',
        ],
      },
      { type: 'heading', level: 3, text: 'Documentation (/docs)' },
      {
        type: 'paragraph',
        text: 'This in-app guide (Overview through Changelog). No sign-in required. Use Pages for a route-by-route catalog.',
      },
      { type: 'heading', level: 3, text: 'Admin dashboard' },
      {
        type: 'list',
        items: [
          'Open Dashboard to list users with photo, name, username link, email, role, and verification',
          'Edit a user’s details and photo, or delete an account with confirmation',
          'Open a user’s profile to review their account and activity',
          'Read the audit log for sign-ins and administrative actions across the system',
        ],
      },
    ],
  },

  pages: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption is a single-page app. The header shows different links depending on whether you are signed in and whether you are an admin. Auth screens use a centered layout without the main app chrome.',
      },
      {
        type: 'table',
        headers: ['Route', 'Access', 'Purpose'],
        rows: [
          ['/', 'Public', 'Home: product summary and shortcuts'],
          ['/lab', 'Public', 'Crypto lab: local symmetric benchmarks (not Vault)'],
          ['/docs, /docs/:section', 'Public', 'In-app documentation (this section)'],
          ['/login', 'Guest only', 'Sign in with email or Google'],
          ['/register', 'Guest only', 'Create a local account or use Google'],
          ['/check-email', 'Public', 'Post-registration: check inbox for verification'],
          ['/verify-email?token=…', 'Public', 'Completes email verification from the link'],
          ['/forgot-password', 'Public', 'Request a password reset email'],
          ['/reset-password?token=…', 'Public', 'Set a new password from the reset link'],
          ['/profile, /profile/:userId', 'Signed in', 'Your profile or admin read-only view of another user'],
          ['/workspace', 'Signed in', 'Encrypt text or files and save envelopes'],
          ['/vault', 'Signed in', 'List, decrypt, preview, download, and delete envelopes'],
          ['/benchmarks', 'Signed in', 'Hybrid benchmarks: size ladder or Vault files (charts + table, local only)'],
          ['/dashboard', 'Admin', 'User directory, edits, deletes, global audit log'],
        ],
      },
      { type: 'heading', level: 3, text: 'App shell (header and footer)' },
      {
        type: 'list',
        items: [
          'Navigation: Home, Crypto lab, Documentation; when signed in add Workspace, Vault, Benchmarks; admins also see Dashboard',
          'Theme menu (palette): light or dark tab, preset swatches, circular reveal on change in Chromium (reduced motion disables animation)',
          'User menu: Profile and sign out; signed-out users see Sign in and Register',
          'Footer: documentation link and development API hint when using the Vite proxy',
        ],
      },
      { type: 'heading', level: 3, text: 'Home (/)' },
      {
        type: 'paragraph',
        text: 'Landing page for the project. Guests see a short explanation of hybrid encryption and buttons to register or sign in. Signed-in users see a snapshot of their account (name, username, role, whether RSA keys are registered), an optional API health check against /api/health, a pipeline overview card, and quick links to Workspace and Profile.',
      },
      { type: 'heading', level: 3, text: 'Crypto lab (/lab)' },
      {
        type: 'paragraph',
        text: 'Public education and benchmarking page. You enter UTF-8 plaintext (or load sample sizes) and run symmetric primitives in the browser only. Nothing is uploaded and nothing is saved to Vault.',
      },
      {
        type: 'list',
        items: [
          'Live run: pick an algorithm, measure encrypt/decrypt (or sign/verify, wrap/unwrap, PBKDF2 where applicable) with median timing',
          'Saved runs in session storage, multi-run compare charts, and an advanced throughput mode on fixed payload sizes',
          'Use Workspace and Vault when you need RSA-wrapped envelopes stored on the server',
        ],
      },
      { type: 'heading', level: 3, text: 'Documentation (/docs)' },
      {
        type: 'paragraph',
        text: 'This documentation site inside the app. /docs redirects to Overview. Each sidebar item is /docs/:sectionSlug (Overview, Architecture, Cryptography, Authentication, User guide, Pages, API, Deployment, Evaluation, Threat model, Changelog). No account is required.',
      },
      { type: 'heading', level: 3, text: 'Sign in (/login)' },
      {
        type: 'paragraph',
        text: 'Guest-only route. Sign in with email or username plus password, or Google when the server enables it. After a successful login, the app returns you to the page you tried to open (location.state.from) or home. It may unlock your RSA keys with the same password when email is verified. Handles unverified email (resend link) and links to forgot password and register.',
      },
      { type: 'heading', level: 3, text: 'Create account (/register)' },
      {
        type: 'paragraph',
        text: 'Guest-only route. Collects name, username, email, and password (policy validated on the client). Optional Google sign-up when enabled. On success, local accounts are usually sent to Check your email with the address in navigation state.',
      },
      { type: 'heading', level: 3, text: 'Check your email (/check-email)' },
      {
        type: 'paragraph',
        text: 'Confirms that a verification message was sent. Shows the email when you arrived from registration. Resend verification calls the API when an email is known; otherwise use resend from the sign-in flow.',
      },
      { type: 'heading', level: 3, text: 'Verify email (/verify-email)' },
      {
        type: 'paragraph',
        text: 'Opened from the link in your inbox (?token=…). Automatically posts the token to the API, then shows success or error. Without a token, explains that the link is incomplete.',
      },
      { type: 'heading', level: 3, text: 'Forgot password (/forgot-password)' },
      {
        type: 'paragraph',
        text: 'Request a reset email for your account. Uses a generic success message so the UI does not reveal whether an email exists in the system.',
      },
      { type: 'heading', level: 3, text: 'Reset password (/reset-password)' },
      {
        type: 'paragraph',
        text: 'Opened from the reset link (?token=…). Set a new password that meets policy. When the account has encryption keys, the success step can re-wrap RSA key material using your previous account password, sign you in, and unlock with the new password. You can skip re-wrap and sign in later from Profile if you still know the old password.',
      },
      { type: 'heading', level: 3, text: 'Profile (/profile and /profile/:userId)' },
      {
        type: 'paragraph',
        text: 'Signed-in users open /profile for their own account. Admins can open another user’s profile at /profile/:userId to review public account fields and activity without decrypting that user’s Vault.',
      },
      {
        type: 'list',
        items: [
          'Photo upload or removal (JPEG, PNG, WebP, size limited) when Cloudinary is configured',
          'Account fields: sign-in method, account password status, crypto keys, Vault envelope count, member since',
          'Quick links to Workspace, Vault, and Benchmarks when setup is complete',
          'Paginated security activity from the audit log (your events, or that user’s when admin-viewing)',
          'Resend verification when your own email is not verified; admins may edit the user in a modal',
        ],
      },
      { type: 'heading', level: 3, text: 'Workspace (/workspace)' },
      {
        type: 'paragraph',
        text: 'Protected encryption console. Requires sign-in, verified email when enforced, and unlocked RSA keys. Plaintext never leaves the device except as ciphertext inside an envelope.',
      },
      {
        type: 'list',
        items: [
          'Text note or file upload (drag-and-drop, category filters, allowed-formats modal)',
          'Pipeline choice: Hybrid AES-GCM + RSA-OAEP or Hybrid ChaCha + RSA when supported',
          'Unique metadata file name per user; encrypt then save via POST /api/payloads',
          'Pipeline status card and optional envelope preview before save',
        ],
      },
      { type: 'heading', level: 3, text: 'Vault (/vault)' },
      {
        type: 'paragraph',
        text: 'Protected decryption console for envelopes you own. The table loads from GET /api/payloads; decrypt, preview, download, and tamper demo run only in the browser.',
      },
      {
        type: 'list',
        items: [
          'Sortable list with type, pipeline, size, and created time; multi-select for bulk actions',
          'Bulk decrypt with progress; results grid with inline preview where possible',
          'Bulk or single delete with type-to-confirm phrases and progress',
          'Bit-flip tamper demo on one selected row to show AEAD failure',
        ],
      },
      { type: 'heading', level: 3, text: 'Benchmarks (/benchmarks)' },
      {
        type: 'paragraph',
        text: 'Signed-in hybrid performance console behind Crypto access gate. Two modes share the same metrics and Chart.js charts: Payload ladder (random bytes, chosen pipeline, standard sizes) and Vault envelopes (up to 12 saved files, per-envelope pipeline and plaintext size). Runs buildEnvelopeWithTimings and openEnvelopeWithTimings; Vault mode downloads each envelope once then benchmarks on plaintext in memory. No envelope updates on the server.',
      },
      {
        type: 'list',
        items: [
          'Setup: mode toggle, ladder checkboxes or vault checklist, Run benchmark',
          'Progress modal with striped bar and per-item labels',
          'Summary cards, three charts (segments, T total, R size), sortable results table',
          'Warmup plus 8 timed rounds up to 1 MB, 3 rounds at 5 MB on ladder; vault rounds follow that file size',
        ],
      },
      { type: 'heading', level: 3, text: 'Dashboard (/dashboard)' },
      {
        type: 'paragraph',
        text: 'Admin-only operations center. Lists all users with avatar, name, username (links to their profile), email, role, and verification. Edit user details or photo, delete users (not yourself) with confirmation, and browse the global audit log with pagination.',
      },
      {
        type: 'callout',
        variant: 'info',
        title: 'Crypto access gate',
        text: 'Workspace, Vault, and Benchmarks may prompt for your account password to unlock wrapped RSA keys. Google-only accounts are asked to set a password first when the server requires it for key unwrap.',
      },
    ],
  },

  api: {
    blocks: [
      {
        type: 'paragraph',
        text: 'The MixEncryption API is JSON over HTTPS under the /api prefix. Authenticated requests send the session cookie automatically from the web app. Integrations should use credentials and the same cookie jar or an approved future token model.',
      },
      {
        type: 'callout',
        variant: 'info',
        title: 'Mutating requests',
        text: 'POST, PATCH, PUT, and DELETE under /api require the header X-MixEncryption-Client: 1. The official web client sends it on every call. Requests without it receive HTTP 403 with a generic message.',
      },
      {
        type: 'callout',
        variant: 'info',
        title: 'Input validation',
        text: 'Bodies are parsed as JSON and validated with Zod before controllers run. Envelope ciphertext fields must match a strict base64 alphabet. Vault metadata fileName rejects path separators and control characters. Route parameters named :id must be a 24-character hex MongoDB ObjectId.',
      },
      { type: 'heading', level: 3, text: 'Health' },
      {
        type: 'table',
        headers: ['Method', 'Path', 'Auth', 'Description'],
        rows: [['GET', '/api/health', 'No', 'Service status and optional feature flags']],
      },
      { type: 'heading', level: 3, text: 'Authentication (/api/auth)' },
      {
        type: 'table',
        headers: ['Method', 'Path', 'Auth', 'Description'],
        rows: [
          ['GET', '/providers', 'No', 'Lists enabled sign-in providers'],
          ['GET', '/google', 'No', 'Starts Google OAuth'],
          ['GET', '/google/callback', 'No', 'Completes Google OAuth and sets session'],
          ['POST', '/register', 'No', 'Creates a local account'],
          ['POST', '/login', 'No', 'Starts a session'],
          ['POST', '/logout', 'Session', 'Ends the session'],
          ['GET', '/me', 'Session', 'Returns the current user'],
          ['GET', '/activity', 'Session', 'Paginated audit events for the current user'],
          ['POST', '/verify-email', 'No', 'Confirms email with a token'],
          ['POST', '/resend-verification', 'No', 'Sends a new verification message'],
          ['POST', '/forgot-password', 'No', 'Starts password reset'],
          ['POST', '/reset-password', 'No', 'Sets a new password with a reset token'],
        ],
      },
      { type: 'heading', level: 3, text: 'Profile (/api/users/me)' },
      {
        type: 'table',
        headers: ['Method', 'Path', 'Auth', 'Description'],
        rows: [
          ['GET', '/vault-summary', 'Session', 'Returns vaultEnvelopeCount for the current user'],
          ['PATCH', '/', 'Session', 'Update name, username, email (re-verifies email when it changes)'],
          [
            'POST',
            '/change-password',
            'Session',
            'Change account password (current + new); client re-wraps RSA keys when registered',
          ],
          ['POST', '/avatar', 'Session', 'Upload profile photo (multipart field avatar)'],
          ['DELETE', '/avatar', 'Session', 'Removes profile photo'],
          [
            'POST',
            '/account-password',
            'Session',
            'Set the account password once (Google users without a password yet)',
          ],
        ],
      },
      { type: 'heading', level: 3, text: 'Administration (/api/admin)' },
      {
        type: 'paragraph',
        text: 'Requires an admin session.',
      },
      {
        type: 'table',
        headers: ['Method', 'Path', 'Description'],
        rows: [
          ['GET', '/users', 'Paginated list of users'],
          ['GET', '/users/:id', 'One user’s profile fields'],
          ['GET', '/users/:id/activity', 'Paginated audit for that user'],
          ['PATCH', '/users/:id', 'Update name, username, email, role'],
          ['DELETE', '/users/:id', 'Delete user'],
          ['POST', '/users/:id/avatar', 'Upload photo for a user'],
          ['DELETE', '/users/:id/avatar', 'Remove photo for a user'],
          ['GET', '/audit', 'Paginated global audit log'],
        ],
      },
      { type: 'heading', level: 3, text: 'Keys and payloads' },
      {
        type: 'paragraph',
        text: 'Requires a verified email and an account password (set at registration, or on first use of Workspace or Vault for Google sign-in). The server stores PEM public keys and password-wrapped private key blobs only. Payload routes store opaque envelopes; there is no server decrypt endpoint.',
      },
      {
        type: 'table',
        headers: ['Method', 'Path', 'Auth', 'Description'],
        rows: [
          ['POST', '/keys', 'Session + verified', 'Register or update RSA public key and wrapped private key material'],
          ['GET', '/keys/me', 'Session + verified', 'Return this user’s key material for browser unlock'],
          ['POST', '/payloads', 'Session + verified', 'Store a new envelope (body: pipeline, ciphertext, iv, authTag, wrappedKey, metadata)'],
          ['GET', '/payloads', 'Session + verified', 'List envelopes (id, pipeline, metadata, timestamps)'],
          ['GET', '/payloads/:id', 'Session + verified', 'Fetch full envelope if owned by the current user'],
          ['DELETE', '/payloads/:id', 'Session + verified', 'Delete own envelope'],
          ['POST', '/payloads/events', 'Session + verified', 'Record DECRYPT_PAYLOAD or TAMPER_DETECTED audit events from the client'],
        ],
      },
      {
        type: 'paragraph',
        text: 'Payload metadata includes fileName (unique per user), mimeType, originalSize, and optional compressedSize. Envelope JSON may be large; the API accepts bodies up to about 52 MiB. Plaintext must not exceed 12 MiB or MongoDB may reject the document.',
      },
      { type: 'heading', level: 3, text: 'Errors and limits' },
      {
        type: 'list',
        items: [
          'HTTP 403: missing or wrong X-MixEncryption-Client on a mutating request',
          'HTTP 400: Zod validation failure or invalid :id format (malformed ObjectId)',
          'HTTP 409: duplicate metadata.fileName for the same user',
          'HTTP 413: request or envelope too large for server or database',
          'Invalid input returns a validation message when safe to do so',
          'Failed sign-in uses generic wording to avoid account enumeration',
          'Too many auth attempts in a short window returns HTTP 429 with a retry message',
          'Decrypt failures in the browser use a generic message; wrong key or tampered ciphertext are not distinguished',
        ],
      },
    ],
  },

  deployment: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption runs as a React front end talking to an Express API and a MongoDB database. Host the UI and API on HTTPS origins that trust each other for cookies and CORS. For Docker, Render, and Vercel roles, see Architecture → Production topology.',
      },
      { type: 'heading', level: 3, text: 'Hosting layout' },
      {
        type: 'table',
        headers: ['Component', 'Role'],
        rows: [
          ['Web app', 'Static React build served to users'],
          ['API', 'Express application handling auth, admin, and envelopes'],
          ['Database', 'MongoDB for users, audit entries, and payloads'],
        ],
      },
      { type: 'heading', level: 3, text: 'Required configuration' },
      {
        type: 'list',
        items: [
          'Database connection string',
          'Secret used to sign session tokens',
          'Allowed browser origin(s) for the web app',
        ],
      },
      { type: 'heading', level: 3, text: 'Optional configuration' },
      {
        type: 'list',
        items: [
          'Outbound email for verification and password reset',
          'Google OAuth client credentials',
          'Cloudinary (or equivalent) for profile photos',
          'Public URL of the web app for links inside email',
        ],
      },
      {
        type: 'paragraph',
        text: 'Keep secrets out of version control and rotate them if they are ever exposed.',
      },
      { type: 'heading', level: 3, text: 'Browser security headers (static host)' },
      {
        type: 'paragraph',
        text: 'When the React app is deployed on Vercel, client/vercel.json attaches defense-in-depth headers to every static response.',
      },
      {
        type: 'list',
        items: [
          'Content-Security-Policy: limits script and connect sources (reduces impact of XSS if it ever occurred)',
          'X-Content-Type-Options: nosniff',
          'X-Frame-Options: DENY (clickjacking)',
          'Referrer-Policy: strict-origin-when-cross-origin',
        ],
      },
      {
        type: 'paragraph',
        text: 'The API uses helmet on Express for its own HTTP headers. Set CORS_ORIGINS to your production UI origin so cookies and the client header work across hosts.',
      },
    ],
  },

  evaluation: {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption includes tools to measure the hybrid pipeline and to compare symmetric algorithms. Results support coursework and transparency about performance tradeoffs.',
      },
      { type: 'heading', level: 3, text: 'Hybrid Benchmarks page' },
      {
        type: 'paragraph',
        text: 'Measures end-to-end hybrid encrypt and decrypt in the browser with the same envelope format as Workspace. Use the ladder for reproducible size sweeps; use Vault mode to include real filenames, pipelines, and plaintext distributions from your account.',
      },
      { type: 'heading', level: 4, text: 'Payload ladder mode' },
      {
        type: 'list',
        items: [
          'Sizes: 1 KB, 10 KB, 100 KB, 500 KB, 1 MB, 5 MB (any subset)',
          'Random UTF-8-safe byte payloads generated locally',
          'Single vault pipeline for all selected sizes (AES-GCM + RSA or ChaCha + RSA)',
          'Median segments after warmup; 8 timed rounds for sizes up to 1 MB, 3 for 5 MB',
        ],
      },
      { type: 'heading', level: 4, text: 'Vault envelope mode' },
      {
        type: 'list',
        items: [
          'Select up to 12 envelopes from GET /api/payloads; each row shows pipeline and stored size',
          'GET /api/payloads/:id once per item; apiBodyToDecryptEnvelope plus openEnvelopeToBytes yields plaintext',
          'Timed loops call buildEnvelopeWithTimings on that plaintext with the envelope pipeline, then openEnvelopeWithTimings on the fresh envelope',
          'Mixed pipelines appear in summary when selection spans AES and ChaCha vault rows',
          'ChaCha items require Web Crypto ChaCha20-Poly1305; unsupported browsers skip those rows instead of failing the whole run',
        ],
      },
      { type: 'heading', level: 4, text: 'Metrics and charts' },
      {
        type: 'list',
        items: [
          'T total: median full round-trip; Throughput: plaintext bytes / T total',
          'R size: byte length of JSON envelope over plaintext bytes (RSA and base64 overhead)',
          'Segment bars: optional DEFLATE (ladder toggle), bulk AEAD encrypt/decrypt, RSA-OAEP wrap/unwrap',
          'Chart colors follow theme presets via useChartThemeColors (Chart.js)',
        ],
      },
      {
        type: 'paragraph',
        text: 'Implementation: client/src/utils/crypto/hybridBenchmarks.js, timingStats.js, and buildEnvelopeWithTimings / openEnvelopeWithTimings in envelope.js. UI: BenchmarksPage.jsx and client/src/components/benchmarks/.',
      },
      { type: 'heading', level: 3, text: 'Crypto lab' },
      {
        type: 'paragraph',
        text: 'Exercises AES and other symmetric options on random data. It does not replace Vault encryption; it illustrates primitive behavior in isolation.',
      },
      { type: 'heading', level: 3, text: 'Integrity demonstration' },
      {
        type: 'paragraph',
        text: 'Vault can demonstrate that flipping bits in stored ciphertext causes AEAD verification to fail, confirming that tampering is detected before plaintext is released.',
      },
      { type: 'heading', level: 3, text: 'Workspace and Vault UX' },
      {
        type: 'list',
        items: [
          'Bulk decrypt reports percent complete and decrypt throughput (MiB/s plaintext) in a modal',
          'Bulk delete reports percent complete and the current file name',
          'Crypto lab supports saved runs and multi-compare charts; results are not stored in Vault',
        ],
      },
    ],
  },

  'threat-model': {
    blocks: [
      {
        type: 'paragraph',
        text: 'MixEncryption is built for a curious or compromised server operator or a stolen database backup. Identity and access control still rely on the API, but payload confidentiality relies on cryptography in your browser.',
      },
      { type: 'heading', level: 3, text: 'What the operator can see' },
      {
        type: 'list',
        items: [
          'Account registration fields, roles, and audit metadata',
          'Public keys and wrapped private keys, not your login password or unlocked private key',
          'Ciphertext envelopes and non-sensitive metadata',
          'Profile photo URLs if photo hosting is enabled',
        ],
      },
      { type: 'heading', level: 3, text: 'What stays with you' },
      {
        type: 'list',
        items: [
          'Plaintext while encrypting or decrypting',
          'AES session keys and an unlocked RSA private key only in browser memory during use',
        ],
      },
      { type: 'heading', level: 3, text: 'Application security' },
      {
        type: 'paragraph',
        text: 'Envelope encryption does not remove the need for normal web hardening. The sections below list what the implementation does for XSS, CSRF, and injection.',
      },
      { type: 'heading', level: 4, text: 'Cross-site request forgery (CSRF)' },
      {
        type: 'list',
        items: [
          'Session JWT in an HttpOnly cookie (not localStorage)',
          'Mutating /api requests require X-MixEncryption-Client: 1; only this SPA sends it via axios',
          'CORS blocks untrusted browser origins from calling the API with credentials',
        ],
      },
      { type: 'heading', level: 4, text: 'Cross-site scripting (XSS)' },
      {
        type: 'list',
        items: [
          'React renders strings as text nodes (no dangerouslySetInnerHTML in the app UI)',
          'Display names and audit text are validated server-side for control and bidi override characters',
          'Content-Security-Policy and related headers on the static host (client/vercel.json); helmet on the API',
        ],
      },
      { type: 'heading', level: 4, text: 'Injection (NoSQL and input)' },
      {
        type: 'list',
        items: [
          'MongoDB access through Mongoose with typed schemas; controllers use validated ids instead of passing raw user strings into queries',
          'Zod on auth, profile, admin, keys, and payload bodies before handlers run',
          'Envelope fields (ciphertext, iv, authTag, wrappedKey) restricted to base64 character set',
          'Vault fileName cannot contain / or \\ or path-like separators; mimeType must look like type/subtype',
          'Invalid :id in URLs returns HTTP 400 before database lookup',
        ],
      },
      { type: 'heading', level: 4, text: 'What this does not stop' },
      {
        type: 'list',
        items: [
          'Malware or XSS that already runs in your browser can still use Web Crypto as you',
          'A stolen session cookie plus your account password still unlocks your vault on that device',
          'TLS is still required on the wire; these controls protect the application layer in addition to HTTPS',
        ],
      },
      { type: 'heading', level: 3, text: 'Admin boundary' },
      {
        type: 'paragraph',
        text: 'Administrators manage accounts and read audit events. They are not given a back door to decrypt another user’s Vault.',
      },
      { type: 'heading', level: 3, text: 'Limits to understand' },
      {
        type: 'list',
        items: [
          'RSA key wrapping does not provide forward secrecy by itself',
          'MongoDB stores whole envelopes; free-tier clusters have limited total disk (often about 512 MiB). Large media fills storage quickly',
          'Maximum about 12 MiB per file plaintext because of the 16 MiB BSON document limit',
          'Your account password protects your wrapped private key',
          'Email password reset updates login only until you re-wrap keys (reset page or Profile change password with current password)',
          'Decrypt audit lines are reported by the client; the server cannot verify decrypt without seeing plaintext',
          'TLS is still required on the wire; this app adds protection at the application layer',
          'Profile photos may use Cloudinary; vault file bytes are not stored in Cloudinary',
        ],
      },
    ],
  },

  changelog: {
    blocks: [
      { type: 'heading', level: 3, text: 'Phase II deliverables' },
      {
        type: 'list',
        items: [
          'Hybrid encryption: RSA key ceremony, Workspace encrypt, Vault decrypt and delete',
          'Workspace: text or file upload, drag-and-drop, category filters, dual vault pipelines, unique file names',
          'Vault: multi-select bulk decrypt with progress and results grid; bulk delete with type-to-confirm and progress',
          'File types: documents, media, code and data (not archives)',
          'Crypto lab: live benchmarks, saved runs, multi-compare, sample message and file benchmarks',
          'Benchmarks: hybrid pipeline ladder and Vault envelope mode, Chart.js charts, and results table',
          'Theme presets: View Transitions circular reveal from header control; charts track CSS theme tokens',
          'Accounts, profile, admin dashboard, in-app documentation, and API reference',
          'Pages documentation: route catalog with access levels, app shell, and per-screen explanations',
          'Audit: payload delete events; rate limit on crypto event reports; reset-password key re-wrap step when Vault keys exist',
          'Workspace: optional raw DEFLATE before hybrid encrypt; Vault decrypt inflates when compressedSize is stored',
          'Application security: X-MixEncryption-Client CSRF header, Zod and safeText validation, ObjectId route checks, CSP on static deploy',
        ],
      },
      { type: 'heading', level: 3, text: 'Not implemented' },
      {
        type: 'list',
        items: [
          'Fixed-block padding after compression to reduce length leakage (teaching note in PROJECT.md)',
          'Sharing envelopes encrypted to another user public key',
          'Object storage for payloads larger than MongoDB document size',
        ],
      },
    ],
  },
};

export function getDocContent(slug) {
  return DOC_SECTION_CONTENT[slug] ?? null;
}
