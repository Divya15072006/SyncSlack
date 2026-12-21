# SyncSlack

**A collaborative workspace management platform designed to bring teams, projects, conversations, and tasks together in one place.**

SyncSlack is a full-stack web application focused on simplifying team collaboration and workspace management. It provides a centralized environment where users can organize workspaces, communicate through channels, manage projects, and track tasks using a Kanban-style workflow.

## Features

- **Authentication:** User registration and login with credential-based authentication.
- **Workspaces:** Create and manage collaborative workspaces.
- **Channels:** Organize team conversations within dedicated channels.
- **Project Management:** Create and manage projects within workspaces.
- **Task Management:** Organize tasks using a Kanban board.
- **Task Comments:** Add comments to tasks for better collaboration.
- **Workspace Members:** Manage workspace membership.
- **Analytics:** Track completion rates, task velocity, status/priority breakdowns, and per-project progress.
- **Server-Side Caching**: Fast analytics loading powered by Upstash Redis with automatic cache invalidation on task mutations.
- **Search:** Search across application resources.
- **Notifications:** Application notification functionality.


## Tech Stack

Category	Technologies
Frontend	Next.js 16, React 19, TypeScript
Styling	Tailwind CSS 4
Backend	Next.js API Routes
Authentication	NextAuth.js v5, bcryptjs
Database	PostgreSQL
Caching	Upstash Redis
Data Fetching	SWR
ORM	Prisma 7
Validation	Zod
Icons	Lucide React
Database Adapter	Prisma PostgreSQL Adapter

## Project Structure

```text
syncslack/
├── prisma/
│   └── schema.prisma
├── public/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── api/
│   │   ├── globals.css
│   │   └── page.tsx
│   ├── components/
│   │   ├── channels/
│   │   ├── layout/
│   │   ├── projects/
│   │   ├── tasks/
│   │   └── workspaces/
│   ├── lib/
│   │   ├── analytics.ts
│   │   ├── auth.ts
│   │   ├── prisma.ts
│   │   └── redis.ts
│   └── validations/
├── prisma.config.ts
├── package.json
└── README.md
```

## Getting Started

Follow these steps to run SyncSlack locally.

### 1. Clone the repository

```bash
git clone https://github.com/Divya15072006/SyncSlack.git
```

### 2. Navigate to the project directory

```bash
cd SyncSlack
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

Add the environment variables required by the application, including your PostgreSQL database connection and authentication configuration.

Refer to `prisma.config.ts` and the authentication configuration for the exact variable names.

**Never commit your `.env` file or expose credentials publicly.**

### 5. Set up the database

Make sure PostgreSQL is running and your database connection is configured.

Run the appropriate Prisma migration command for your project schema.

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development Status

SyncSlack is actively under development. New features, improvements, and refinements are being introduced as development progresses.

## Future Improvements

- Real-time messaging and collaboration.
- Enhanced notification experience.
- Advanced project tracking.
- Improved workspace collaboration.
- Additional productivity features.

## Author

**Divya Bodke**

GitHub: [@Divya15072006](https://github.com/Divya15072006)

---

*Built to explore full-stack development and create better ways for teams to collaborate.*
