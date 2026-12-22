# SyncSlack

### A Collaborative Workspace for Teams

SyncSlack is a full-stack team collaboration platform that brings workspace management, project tracking, task management, and team communication together in one centralized application.

Designed to simplify how teams organize their work, SyncSlack provides dedicated workspaces, project-based task boards, and channel-based communication with collaboration features that keep team members connected.

**Live Demo:** [sync-slack.vercel.app](https://sync-slack.vercel.app/)

**Repository:** [GitHub](https://github.com/Divya15072006/SyncSlack)



## Overview

SyncSlack provides teams with a unified environment to manage projects, coordinate tasks, and communicate through dedicated channels.

The application combines role-based access control, Kanban workflows, collaborative messaging, file sharing, and analytics to support team productivity.

## Features

### 1. Workspace Management
- Create and manage multiple workspaces.
- Invite and manage workspace members.
- Role-based access control with Admin, Project Manager, and Member roles.
- Workspace-level membership and permission checks.

### 2. Project & Task Management
- Create and organize projects within workspaces.
- Manage tasks through a Kanban board.
- Three task statuses: To Do, In Progress, and Completed.
- Task priorities: Low, Medium, and High.
- Add comments to tasks.
- Drag and drop tasks between workflow stages.
- Import tasks from Jira.

### 3. Channel-Based Communication
- Dedicated channels for organized team discussions.
- Send, edit, and delete messages.
- Message editing indicators with timestamps.
- Emoji reactions with grouped counts.
- Live @mention autocomplete for workspace members.
- Highlighted member mentions within messages.

### 4. Messaging & Presence
- Message read receipts with single and double ticks.
- Expandable reader lists showing who has viewed a message.
- Online and offline presence indicators.
- Last-seen tracking for workspace members.
- SWR-based polling for near-real-time message updates.
- Optimistic UI updates for a responsive experience.

### 5. File & Document Sharing
- Upload images and documents within conversations.
- Support for PDF, Word, Excel, TXT, and CSV files.
- File uploads up to 50 MB.
- Pending upload previews.
- Inline image previews and downloadable attachment cards.
- Vercel Blob for file storage.

### 6. Analytics Dashboard
- Overall task completion rate.
- Total task count and active workload.
- High-priority task tracking.
- Task distribution by status and priority.
- Project-wise completion progress.
- Workspace activity overview.

### 7. Additional Features
- Global search across tasks, projects, and messages.
- Application notifications.
- Channel-specific color themes.
- Date separators for message organization.
- Manual synchronization and refresh.
- Jira integration for task imports.



## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js App Router, API Routes |
| Authentication | NextAuth.js, bcryptjs |
| Database | PostgreSQL |
| ORM | Prisma |
| Data Fetching | SWR |
| Caching | Upstash Redis |
| File Storage | Vercel Blob |
| Validation | Zod |
| Icons | Lucide React |
| Deployment | Vercel |
| Version Control | Git, GitHub |


## Architecture & Implementation

### Application Architecture

SyncSlack follows a full-stack architecture using Next.js App Router.

- **Frontend:** React components and Tailwind CSS for the application interface.
- **Backend:** Next.js API routes handle application operations and business logic.
- **Authentication:** NextAuth.js manages authentication, with bcryptjs for password hashing.
- **Database:** PostgreSQL stores users, workspaces, memberships, projects, tasks, messages, and related records.
- **ORM:** Prisma handles database queries and schema management.
- **Data Synchronization:** SWR provides data fetching, caching, optimistic updates, and periodic revalidation.
- **Caching:** Upstash Redis supports server-side caching, including analytics data.
- **File Storage:** Vercel Blob handles document and image uploads through signed client uploads.

### Database Design

The database is organized around the following core models:

| Domain | Models |
|---|---|
| Users & Access | User, Workspace, WorkspaceMember, Invite, PasswordResetToken |
| Project Management | Project, Task, Comment |
| Messaging | Channel, Message, MessageRead, MessageAttachment, MessageReaction |

Additional implementation details include:
- `lastSeenAt` for member presence tracking.
- `externalKey` for imported task identification.
- `editedAt` for message editing timestamps.
- Dedicated message read records and reaction records.


## Project Structure

```text
SyncSlack/
│
├── prisma/
│   └── schema.prisma
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── api/
│   │   ├── globals.css
│   │   └── page.tsx
│   │
│   ├── components/
│   │   ├── channels/
│   │   ├── layout/
│   │   ├── projects/
│   │   ├── tasks/
│   │   └── workspaces/
│   │
│   ├── lib/
│   │   ├── analytics.ts
│   │   ├── auth.ts
│   │   ├── prisma.ts
│   │   └── redis.ts
│   │
│   └── validations/
│
├── prisma.config.ts
├── package.json
├── package-lock.json
└── README.md
```


## Getting Started

Follow these steps to run SyncSlack locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- A PostgreSQL database

You'll also need credentials for the external services used by the application.

### 1. Clone the Repository

```bash
git clone https://github.com/Divya15072006/SyncSlack.git
```

### 2. Navigate to the Project Directory

```bash
cd SyncSlack
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Configure the required service credentials:

```env
DATABASE_URL="your_postgresql_connection_string"

UPSTASH_REDIS_REST_URL="your_upstash_redis_url"
UPSTASH_REDIS_REST_TOKEN="your_upstash_redis_token"

BLOB_READ_WRITE_TOKEN="your_vercel_blob_token"
```

Use your own credentials from the respective service dashboards. Also configure any additional authentication or email variables required by your local setup.

**Important:** Never commit environment files, API tokens, database credentials, or other secrets to GitHub.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Synchronize the Database Schema

For a development database without an existing migration workflow:

```bash
npx prisma db push
```

### 7. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.


## Environment & Deployment

SyncSlack is deployed on Vercel.

The production environment uses:

- **Vercel:** Application hosting and deployment.
- **Neon:** Hosted PostgreSQL database.
- **Upstash:** Redis infrastructure.
- **Vercel Blob:** File and document storage.

Production environment variables are configured through the Vercel project settings rather than committed to the repository.


## Learning & Development

Building SyncSlack involved working across multiple areas of full-stack development, including:

- Designing relational database schemas.
- Implementing authentication and role-based authorization.
- Developing API routes and server-side application logic.
- Managing asynchronous data fetching and synchronization.
- Implementing optimistic UI updates.
- Integrating external services and APIs.
- Handling file uploads and persistent storage.
- Building analytics and caching mechanisms.
- Deploying and maintaining a production application.

The project provided practical experience in developing a collaborative application with interconnected frontend, backend, database, and infrastructure components.


## Author

**Divya Bodke**

- GitHub: [@Divya15072006](https://github.com/Divya15072006)
- Project: [SyncSlack](https://github.com/Divya15072006/SyncSlack)
- Live Application: [sync-slack.vercel.app](https://sync-slack.vercel.app/)


*Built with a focus on full-stack engineering, collaborative workflows, and practical software development.*
