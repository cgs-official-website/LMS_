# NEXORA

**NEXORA – Intelligent Learning & Capability Development Ecosystem**

NEXORA is a SaaS-based learning and capability development platform designed for educational institutions, corporate organisations, training institutes, and individual learners.

The platform aims to provide structured learning, skill development, practical assessments, and personalised learning experiences.

## Technology Stack

### Frontend
- React
- Vite
- React Router DOM
- CSS

### Backend
- Node.js
- Express.js
- REST APIs
- JWT Authentication
- bcryptjs

### Database
- PostgreSQL
- Prisma ORM

## Project Structure

```text
LMS_Project/
│
├── src/                  # React frontend
├── public/               # Public assets and logo
├── backend/              # Node.js backend
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── server.js
│   ├── prisma.js
│   ├── package.json
│   └── .env.example
│
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd LMS_Project
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure PostgreSQL

- Install and start PostgreSQL.
- Create a local database named `nexora`.
- Copy `.env.example` to `.env`.
- Update the database connection URL with your own PostgreSQL password.
- Set your own JWT secret.

Never upload your actual `.env` file to GitHub.

### 5. Set Up Prisma

From inside the `backend` folder, run:

```bash
npx prisma generate
npx prisma migrate deploy
```

### 6. Start the Backend

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 7. Start the Frontend

Open another terminal at the project root:

```bash
npm run dev
```

## Available Frontend Scripts

- `npm run dev` – Start the Vite development server.
- `npm run build` – Create a production build.
- `npm run preview` – Preview the production build.
- `npm run lint` – Check the source code using Oxlint.

## Current Development Status

The project currently includes:
- Responsive frontend foundation.
- Initial Express backend setup.
- PostgreSQL database connection through Prisma.
- JWT-based authentication.
- Multiple role assignments.
- Role-based authorization.
- Initial Super Admin user-management APIs.

Additional LMS modules and frontend-backend integrations are under development.

## Team Development

NEXORA is developed collaboratively by a four-member team.

Each member works on a separate feature branch. Changes are integrated into the main branch through GitHub.

**Important:** Each developer must configure their own local PostgreSQL database and `.env` file.
