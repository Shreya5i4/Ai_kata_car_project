# DriveStock

## Overview
DriveStock is a smart dealership inventory platform designed for modern automotive retail operations. It combines a secure NestJS API with a polished React frontend so customers can browse and purchase stock while admins can manage inventory, respond to low-stock events, and monitor the dealership's internal performance.

## Problem Statement
Dealership operations often require clean inventory visibility, role-based access, and safe transactional updates when multiple customers purchase the same vehicle at once. DriveStock addresses this by combining strong backend validation, JWT-based auth, Prisma/PostgreSQL persistence, and a simple but professional customer/admin experience.

## Features
- Customer registration and login
- JWT authentication and password hashing
- Role-based admin/customer authorization
- Vehicle creation, editing, deletion, and pagination
- Combined vehicle search and filtering
- Inventory status tracking for in-stock, low-stock, and out-of-stock vehicles
- Safe purchase flow with inventory checks and transaction-ready patterns
- Admin restocking and inventory dashboards
- Swagger API documentation
- React UI with a protected live inventory workspace and responsive dealership cards

## User Roles
### Customer
- Register and log in
- Browse available vehicles
- Search and filter inventory
- Purchase vehicles when in stock

### Admin
- Log in with admin credentials
- Add, update, and delete vehicles
- Restock vehicles
- Review dealership inventory analytics

## Technology Stack
### Backend
- Node.js
- TypeScript
- NestJS
- PostgreSQL
- Prisma ORM
- JWT
- bcrypt
- class-validator
- Jest
- Supertest
- Swagger/OpenAPI

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query (planned to be added in later iterations)
- Vitest
- React Testing Library

## Architecture
The project follows a modular monolith design with separate backend modules for auth, vehicles, Prisma, and common utilities. Controllers handle HTTP concerns while services own business logic and validation. Prisma is the database access layer and PostgreSQL is the source of truth for inventory management.

## Database Design
The planned schema includes:
- User with unique email, role, password hash, and purchase histories
- Vehicle with make, model, category, price, quantity, and inventory status
- Purchase with vehicle and user relationships and price-at-purchase retention

## API Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/vehicles
- GET /api/vehicles
- GET /api/vehicles/search
- PUT /api/vehicles/:id
- DELETE /api/vehicles/:id
- POST /api/vehicles/:id/purchase
- POST /api/vehicles/:id/restock

## Authentication
Authentication is implemented with NestJS JWT and bcrypt hashing. Passwords are never stored in plaintext, and JWTs are required for protected endpoints. The frontend supports customer registration, login, persistent sessions, and sign out.

## Authorization
Role-based authorization is enforced with custom decorators and guards. Customers cannot call admin-only endpoints. The backend is the source of truth; frontend restrictions are never accepted as a substitute for server-side checks.

## TDD Approach
The backend was developed with a red-to-green process: failing tests first, minimum implementation, and then validation. This is especially important for purchase safety and inventory validation.

## Testing
The project includes Jest unit tests for authentication and vehicle behavior, plus a Vitest rendering test for the frontend. Run `npm test` from `backend` and `frontend` separately.

## Test Results
Current status: backend and frontend tests pass, both applications build successfully, and the seeded API has been smoke-tested through login and protected inventory access.

## Screenshots
No production screenshots are included yet because the complete full-stack features are still being finalized.

## Setup
1. Install dependencies for backend and frontend.
2. Configure PostgreSQL and the environment variables.
3. Run `npx prisma migrate dev` and `npx prisma db seed` from `backend`.
4. Start the backend with `npm run start:dev`.
5. Start the frontend with `npm run dev`.

## Environment Variables
See the backend .env.example file for required values.

## Database Setup
PostgreSQL must be running locally or via a managed database. The backend expects a PostgreSQL DATABASE_URL in the environment.

The seed script creates these local demo accounts:
- Admin: `admin@drivestock.com` / `AdminPass123!`
- Customer: `aarav@example.com` / `CustomerPass123!`

## Running Backend
From the backend folder:
- npm install
- npm run start:dev

## Running Frontend
From the frontend folder:
- npm install
- npm run dev

## Swagger
Swagger is configured with the NestJS OpenAPI module and is served under /api/docs in development.

## Git Workflow
The repo intentionally keeps changes in meaningful phases to show engineering discipline and traceability.

## My AI Usage
AI tools were used to help with:
- initial project scaffolding and architecture planning
- backend TDD test generation
- debugging dependency and configuration issues
- refactoring the app module and API structure
- documentation drafting and README updates

Limitations and manual verification:
- AI-generated code was checked manually and adjusted for correctness.
- Real runtime verification was performed by running the tests and tool commands directly.
- No fake deployment or fake coverage numbers were created.

## PROMPTS.md
The raw AI prompts used during development are tracked in PROMPTS.md.

## Deployment
Deployment has not been verified yet. The system is prepared for production-oriented configuration but not claimed as deployed.

## Current Scope
- Customers can register, sign in, search inventory, and purchase available vehicles.
- Admins can add, restock, and delete vehicles from the protected workspace.
- Inventory status is derived from quantity and purchase records retain the purchase-time price.
- The frontend build currently emits non-blocking Tailwind at-rule warnings from the Vite CSS minifier.
