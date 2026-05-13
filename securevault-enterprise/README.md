# SecureVault Enterprise

A secure, enterprise-grade document vault web application built to demonstrate modern security concepts including authentication, authorization, encryption, digital signatures, and secure communication.

## Features (Mapped to Project Requirements)

| Requirement | Implementation |
|-------------|----------------|
| **User Registration & Login** | Local registration with email + password, login with JWT |
| **Password Hashing** | bcrypt with salt rounds 12 |
| **Password Policy** | Min 12 chars, uppercase, lowercase, digit, special character |
| **JWT Authentication** | Access tokens signed with HS256 |
| **OAuth Login** | GitHub OAuth and Google OAuth |
| **Two-Factor Authentication (2FA)** | TOTP-based using `speakeasy` (Google/Microsoft Authenticator compatible) |
| **Role-Based Access Control (RBAC)** | `admin`, `manager`, `user` roles with protected routes |
| **Document Upload / View / Download / Delete** | RESTful API with ownership and role checks |
| **Document Encryption** | AES-256-GCM with random IV per file |
| **SHA-256 Hash** | Generated on upload and verified on download/verify |
| **Digital Signatures** | RSA-3072 signatures for integrity and non-repudiation |
| **HTTPS** | Auto-detected from `certs/` folder and `HTTPS_ENABLED` flag |
| **Audit Logging** | Every security event logged to PostgreSQL |
| **MITM Simulation Guide** | Included below for Wireshark demonstration |

---

## Prerequisites

- [Node.js](https://nodejs.org/) 20+ (LTS recommended)
- [Docker Desktop](https://www.docker.com/products/docker-desktop) (to run PostgreSQL easily)
- [Git](https://git-scm.com/)
- [OpenSSL](https://www.openssl.org/) (usually bundled with Git on Windows)
- A Google Cloud account (optional, only if you want Google OAuth)
- A GitHub account (optional, only if you want GitHub OAuth)

---

## 1) Start the Database (PostgreSQL)

The easiest way is using the included `docker-compose.yml`. Open a terminal in the **project root** (the folder containing `docker-compose.yml`) and run:

```bash
docker-compose up -d
```

- This starts PostgreSQL on port `5432`.
- **Important:** Port `5432` is a database protocol port (not a website). You cannot open it in a browser. It only speaks the Postgres wire protocol.
- If you use **pgAdmin** or any Postgres client, connect with:
  - Host: `localhost`
  - Port: `5432`
  - Database: `securevault`
  - Username: `postgres`
  - Password: `postgres`

### 1.1) Create the tables

After the container is running, apply the schema:

```bash
cd database
psql -h localhost -U postgres -d securevault -f schema.sql
```

> On Windows you can use pgAdmin's Query Tool instead of `psql`.

### 1.2) (Optional) Add demo accounts

```bash
psql -h localhost -U postgres -d securevault -f seed.sql
```

Demo accounts:
| Email | Password | Role |
|-------|----------|------|
| `admin@securevault.local` | `SecurePass123!` | admin |
| `manager@securevault.local` | `SecurePass123!` | manager |
| `user@securevault.local` | `SecurePass123!` | user |

---

## 2) Generate Encryption & Signing Keys

### 2.1) AES-256 encryption key

```bash
cd server
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copy the printed value into `server/.env` as `FILE_ENCRYPTION_KEY_BASE64`.

### 2.2) RSA signing keys

```bash
cd server
mkdir -p keys
openssl genpkey -algorithm RSA -out keys/private.pem -pkeyopt rsa_keygen_bits:3072
openssl rsa -pubout -in keys/private.pem -out keys/public.pem
```

---

## 3) Configure OAuth Apps

### 3.1) GitHub OAuth

1. Go to **GitHub Settings > Developer settings > OAuth Apps > New OAuth App**.
2. Set **Authorization callback URL** to:
   ```
   http://localhost:5000/api/auth/github/callback
   ```
3. Copy the **Client ID** and **Client Secret** into `server/.env`:
   ```env
   GITHUB_CLIENT_ID=your_github_client_id
   GITHUB_CLIENT_SECRET=your_github_client_secret
   ```

### 3.2) Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/) > APIs & Services > Credentials > Create Credentials > OAuth client ID.
2. Application type: **Web application**.
3. Add an authorized redirect URI:
   ```
   http://localhost:5000/api/auth/google/callback
   ```
4. Copy **Client ID** and **Client Secret** into `server/.env`:
   ```env
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```

> **Note:** OAuth is used here **only** as an alternative login method (not a required registration field). Users can register with email/password and later link GitHub/Google by logging in with them if the email matches.

---

## 4) Environment Variables

Copy `server/.env.example` to `server/.env` and fill in the real values:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/securevault
JWT_SECRET=change_this_to_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=8h
FILE_ENCRYPTION_KEY_BASE64=<paste_the_base64_key_from_step_2_1>
GITHUB_CLIENT_ID=<your_github_client_id>
GITHUB_CLIENT_SECRET=<your_github_client_secret>
GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback
GOOGLE_CLIENT_ID=<your_google_client_id>
GOOGLE_CLIENT_SECRET=<your_google_client_secret>
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
HTTPS_ENABLED=false
HTTPS_KEY_PATH=./certs/server.key
HTTPS_CERT_PATH=./certs/server.crt
```

---

## 5) Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

---

## 6) Run the Backend

```bash
cd server
npm run dev
```

- Default API URL: `http://localhost:5000`
- The root `/` will return a JSON message telling you this is an API backend (not a blank error).

### If you see "Route not found"
That is normal if you open `http://localhost:5000/` directly in a browser. The backend is an API, not a website. Use the frontend (`http://localhost:5173`) or tools like `curl` / Postman to call endpoints such as `/api/auth/login`.

---

## 7) Run the Frontend

```bash
cd client
npm run dev
```

- Default UI URL: `http://localhost:5173`

---

## 8) Enable HTTPS (Required for Project)

Generate a self-signed certificate for local HTTPS demonstration:

```bash
cd server
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -keyout certs/server.key -out certs/server.crt -days 365 -nodes -subj "/CN=localhost"
```

Then set in `server/.env`:
```env
HTTPS_ENABLED=true
```

Restart the backend. It will now serve on `https://localhost:5000`.

> The frontend dev server runs HTTP by default; in production you would serve the built `dist/` folder behind the same HTTPS server or a reverse proxy.

---

## 9) Wireshark MITM Simulation Guide

This section explains how to demonstrate the importance of HTTPS using Wireshark.

### 9.1) Capture HTTP traffic (insecure)

1. Set `HTTPS_ENABLED=false` in `server/.env` and restart the backend.
2. Open **Wireshark** and start capturing on your active network interface (e.g., `Wi-Fi` or `Ethernet`).
3. In the display filter, type: `http`
4. From the frontend, log in with a test account.
5. In Wireshark, look for `POST /api/auth/login` packets.
6. Right-click a packet > **Follow > HTTP Stream**.
7. You will see the JSON payload (including email and password) in **plain text**.

### 9.2) Capture HTTPS traffic (secure)

1. Set `HTTPS_ENABLED=true`, ensure certificates exist, and restart the backend.
2. In Wireshark, change the display filter to: `tls`
3. Perform the same login action.
4. Inspect the `POST` packets. The payload is now encrypted inside the TLS layer and appears as unreadable binary data.

### 9.3) Screenshots for your report

- Take a screenshot of the **HTTP stream** showing the plain-text password.
- Take a screenshot of the **TLS packets** showing encrypted data.
- Include both in your project documentation with a short explanation.

---

## 10) Push to GitHub

If you want to connect this local project to a GitHub repository (so the **entire** project is pushed), follow these steps:

```bash
# 1. Make sure you are inside the project root (the folder with .git)
cd securevault-enterprise

# 2. Create a new empty repository on GitHub (do NOT initialize with README if you already have one)
#    Copy the repository URL, e.g., https://github.com/yourusername/securevault-enterprise.git

# 3. Add the remote
git remote add origin https://github.com/yourusername/securevault-enterprise.git

# 4. Push everything
git branch -M main
git push -u origin main
```

> **Security tip:** `server/.env` and `server/keys/` are already ignored in `.gitignore` so they will **not** be pushed. You must never commit secrets.

---

## Project Structure

```
securevault-enterprise/
├── client/               # React frontend (Vite)
│   ├── src/
│   │   ├── pages/        # Login, Register, Dashboard, Documents, Verify, Admin, Manager
│   │   ├── components/   # Reusable UI pieces
│   │   ├── context/      # AuthContext (global auth state)
│   │   └── api.js        # API client with JWT injection
│   └── package.json
├── server/               # Node.js + Express backend
│   ├── src/
│   │   ├── routes/       # auth, documents, admin, users
│   │   ├── middleware/   # auth, upload, error handling
│   │   ├── services/     # crypto, signatures, JWT, password, OTP
│   │   └── utils/        # audit, asyncHandler
│   ├── certs/            # HTTPS certificates (ignored by git)
│   ├── keys/             # RSA signing keys (ignored by git)
│   ├── uploads/          # Encrypted file storage
│   └── package.json
├── database/
│   ├── schema.sql        # Postgres table definitions
│   ├── seed.sql          # Demo accounts
│   └── migration_001_add_google_id.sql
├── docker-compose.yml    # One-command Postgres setup
└── README.md             # This file
```

---

## Default Ports

| Service | URL | Notes |
|---------|-----|-------|
| Frontend | `http://localhost:5173` | React dev server |
| Backend API | `http://localhost:5000` | Express API |
| Database | `localhost:5432` | Postgres wire protocol (not a browser URL) |

---

## Troubleshooting

### "Cannot connect to database"
- Make sure Docker is running: `docker ps`
- Make sure the `securevault` database exists inside Postgres.
- Verify `DATABASE_URL` in `server/.env` matches the Docker credentials.

### "Route not found" when opening `localhost:5000`
- The backend does not serve HTML pages. It only serves JSON API responses. Use the frontend URL (`localhost:5173`) in your browser.

### "Invalid signature" when verifying a document
- Ensure `server/keys/private.pem` and `server/keys/public.pem` exist and match. If you regenerate keys, previously uploaded documents will fail verification (by design).

### "Port 5432 is not working"
- Port 5432 is not a web page. Use pgAdmin, DBeaver, or `psql` to connect.

---

## License

This project is created for educational purposes (Final Project - Data Integrity and Authentication).
