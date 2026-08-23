# DriveStock implementation plan

## Phase 1 — Project initialization
- Confirm repo state and toolchain
- Create root workspace and project folders
- Establish baseline Git and environment setup

## Phase 2 — Database and Prisma
- Configure Postgres + Prisma in the backend
- Define User, Vehicle, and Purchase models
- Add migrations and seed data

## Phase 3 — Authentication with TDD
- Add failing auth tests for register/login
- Implement validation, hashing, and JWT issuance
- Verify secure auth flow

## Phase 4 — Authorization
- Add role decorators and guards
- Enforce customer/admin permissions on backend endpoints

## Phase 5 — Vehicle CRUD with TDD
- Add failing tests for create/list/update/delete/search
- Implement vehicle service and controller logic
- Add pagination and validation

## Phase 6 — Purchases and restocks
- Add concurrency-safe purchase tests first
- Implement atomic stock updates and purchase records
- Add admin restock API

## Phase 7 — Backend integration and docs
- Add Swagger/OpenAPI and API validation handling
- Run backend tests and coverage

## Phase 8 — Frontend app
- Create React + Tailwind app
- Build auth screens, dashboards, and protected routes
- Add frontend tests for core flows

## Phase 9 — Final verification
- Run lint, type check, and coverage
- Update README, PROMPTS.md, and test reports
- Prepare deployment-ready configuration
