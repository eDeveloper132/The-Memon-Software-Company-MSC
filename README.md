<p align="center">
  <img src="storage/logo/logo.jpg" alt="The Memon Software Company (MSC) Pvt Ltd Logo" width="180" />
</p>

<h1 align="center">The Memon Software Company (MSC) Pvt Ltd</h1>

<p align="center">
  Full-stack TypeScript web platform for <strong>The Memon Software Company (MSC) Pvt Ltd</strong> — featuring the company showcase, authentication portal, real-time capabilities, and modular Express + MongoDB backend.
</p>

---

## Project Status

> **In Active Scaffolding / Early Development** — The repository structure, core dependencies, TypeScript configuration, and Prompt History Records (`PHR/`) are initialized; backend routes, services, and frontend components are being implemented.

---

## Key Features (Planned & Scaffolded)

- **Company Website & Showcase**
  - Modular frontend components for navigation (`header.ts`, `footer.ts`), company projects (`projects_gallery.ts`, `project_urls.ts`), team gallery (`team_pictures_gallery.ts`), location map (`embed_map.ts`), and inquiries (`contact_form.ts`).
- **User Authentication & Recovery**
  - Dedicated pages for sign-in (`sign_in.html`), registration (`sign_up.html`), and password recovery (`recover_pass.html`), supported by `bcrypt` password hashing, `cookie-parser`, and `services/email.service.ts`.
- **Modular Backend Architecture**
  - Clean separation across `config/`, `routes/`, `controllers/`, `middlewares/`, `services/`, and `helpers/` built on Express 5 and TypeScript (ESM).
- **Real-Time Communication**
  - WebSocket support powered by `socket.io` attached to the Node.js HTTP server (`index.ts`).
- **Database Integration**
  - MongoDB data modeling and persistence via `mongoose`.
- **Prompt History Records (`PHR/`)**
  - Chronological Markdown logs tracking architectural decisions, workflow analysis, and repository updates.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Language & Runtime** | TypeScript (`^7.0.2`), Node.js (ESM / `"type": "module"`, Node `>= 22`) |
| **Backend Framework** | Express (`^5.3.0`), `cors`, `cookie-parser`, `dotenv` |
| **Real-Time** | Socket.IO (`^4.8.4`) |
| **Database** | MongoDB via Mongoose (`^9.13.6`) |
| **Security & Auth** | `bcrypt` (`^6.0.0`) |
| **CLI / Logging** | `chalk` (`^6.0.1`) |
| **Frontend** | HTML5, CSS3 (`public/css/global.css`), modular TypeScript components (`public/components/`) |
| **Deployment** | Vercel (`vercel.json`) |

---

## Project Structure

```text
MSC/
├── config/                    # Application & database configuration
├── controllers/               # Route request handlers
├── helpers/                   # Reusable utility functions
├── middlewares/               # Express middleware (auth, validation, errors)
├── routes/                    # API & page route definitions
├── services/                  # Business logic & external integrations
│   └── email.service.ts       # Email delivery service (e.g., recovery, contact)
├── public/                    # Frontend pages, styles, and UI components
│   ├── auth/                  # Auth-related client scripts/assets
│   ├── components/
│   │   ├── contact_form.ts
│   │   ├── embed_map.ts
│   │   ├── footer.ts
│   │   ├── header.ts
│   │   ├── project_urls.ts
│   │   ├── projects_gallery.ts
│   │   └── team_pictures_gallery.ts
│   ├── css/
│   │   └── global.css
│   ├── ts/
│   │   └── global.ts
│   ├── index.html             # Main landing page
│   ├── sign_in.html           # Sign-in page
│   ├── sign_up.html           # Sign-up page
│   └── recover_pass.html      # Password recovery page
├── storage/
│   └── logo/
│       └── logo.jpg           # MSC company logo
├── PHR/                       # Prompt History Records (change & decision logs)
├── index.ts                   # Application entry point (Express + Socket.IO)
├── package.json               # Dependencies & project metadata
├── tsconfig.json              # TypeScript compiler configuration
├── vercel.json                # Vercel deployment configuration
├── .gitignore                 # Ignored files & directories
├── LICENSE                    # MIT License
└── README.md                  # Project documentation
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22` (required by ESM dependencies such as `chalk` v6)
- **npm**
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Clone the Repository

```bash
git clone https://github.com/eDeveloper132/The-Memon-Software-Company-MSC.git
cd The-Memon-Software-Company-MSC
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root (`.env` is gitignored via `.gitignore`):

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/msc
CORS_ORIGIN=http://localhost:3000
```

> Add email provider credentials and auth secrets here as `services/email.service.ts` and authentication middlewares are implemented.

### 4. TypeScript Compilation

Build and dev scripts (`dev`, `build`, `start`) are not yet configured in `package.json`. Once `tsconfig.json` (`rootDir` / `outDir`) and `index.ts` are finalized, you can compile with:

```bash
npx tsc
```

---

## Deployment

This project includes a [vercel.json](vercel.json) file for deploying to **Vercel**. Before deploying:
1. Configure `vercel.json` routing for Express / static assets.
2. Add your environment variables (such as `MONGODB_URI` and email credentials) in the Vercel project settings.
3. Ensure frontend `.ts` files under `public/` are compiled/bundled into `.js` prior to serving.

---

## Prompt History Records (`PHR/`)

All major setup steps, architectural reviews, and configuration updates are recorded chronologically in the [`PHR/`](PHR/) directory to keep a transparent audit trail of how the project evolves.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

Copyright © 2026 **Muhammad Ilyas**
