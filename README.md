# IndustrIQ

IndustrIQ is a smart-factory operations web application for workplace safety, workforce management, surveillance, and production reporting.

## Features

- Role-based dashboards for administrators, HR supervisors, and employees
- Employee directory, attendance, and leave workflows
- Camera and surveillance views, incident reporting, and AI event monitoring
- Visitor management, production tracking, and operational reports
- MongoDB-backed API routes
- Optional integration with a FastAPI AI inference service; AI monitoring can use simulated events when the service is unavailable

## Tech stack

- Next.js 15 with the App Router
- React 19
- MongoDB
- Tailwind CSS 4

## Requirements

- Node.js 18.18 or newer
- npm
- A MongoDB instance for application data and API features

## Getting started

From the repository root, install the dependencies and create the local environment file:

```powershell
cd Web
npm install
Copy-Item .env.example .env.local
```

Edit `Web/.env.local` and set `MONGODB_URI` to your MongoDB connection string. `MONGODB_DB` is optional and defaults to `industriq`.

Start the development server:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To connect an AI inference service, optionally set `FASTAPI_AI_URL` in `Web/.env.local`. It defaults to `http://127.0.0.1:8000`. Without a reachable service, AI event monitoring uses simulated results.

## Available scripts

Run these commands from the `Web` directory:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |

## Project layout

```text
Web/
  src/app/          Pages and API routes
  src/backend/      Database, authentication, and AI service helpers
  src/components/   Shared UI components and app providers
  public/images/    Application images
```

## Security note

This project is a development/demo application. Review and harden authentication, authorization, password storage, and other security controls before deploying it with real users or sensitive data.
