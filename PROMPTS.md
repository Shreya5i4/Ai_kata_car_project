# DriveStock — AI Development Prompts

This file contains the prompts used during development of DriveStock.
The prompts are preserved in chronological order to document how AI
assistance was used during the project.

## Prompt 1 — Project Architecture

I am building a full-stack placement assessment project called DriveStock,
a Car Dealership Inventory System.

The repository already contains a basic backend and frontend structure.
Do NOT rebuild the project from scratch.

First, inspect the entire existing repository and understand the current
implementation.

Technology requirements:
- Backend: Node.js + TypeScript + NestJS
- Database: PostgreSQL
- ORM: Prisma
- Authentication: JWT
- Password hashing: bcrypt
- Validation: class-validator
- Backend testing: Jest + Supertest
- API documentation: Swagger/OpenAPI
- Frontend: React + TypeScript + Vite
- Styling: Tailwind CSS
- Frontend testing: Vitest + React Testing Library

Assessment requirements:
1. User registration and login
2. JWT authentication
3. Role-based authorization
4. Vehicle CRUD
5. Vehicle search by make, model, category, and price range
6. Vehicle purchase
7. Inventory quantity management
8. Admin-only restocking
9. Admin-only deletion
10. Responsive React SPA
11. TDD with meaningful tests
12. Clean architecture and maintainable code
13. Swagger API documentation
14. README.md
15. PROMPTS.md documenting AI usage

IMPORTANT:
- Do not modify files yet.
- Do not install unnecessary dependencies.
- Do not rewrite working code.
- Identify what is already implemented.
- Identify what is incomplete.
- Identify bugs or architectural problems.
- Compare the current project against every assessment requirement.
- Check package.json files, Prisma schema, modules, controllers,
  services, guards, DTOs, tests, frontend routes, components, and
  environment configuration.

At the end, provide:
1. Current architecture
2. Implemented features
3. Missing features
4. Potential bugs
5. Security concerns
6. TDD gaps
7. Recommended implementation order

Wait for my approval before making major changes.

## Prompt 2 — Backend Setup

After Copilot audits the project:
Based on the existing DriveStock codebase, design a clean modular
architecture without unnecessarily rewriting the existing project.

The architecture should follow separation of concerns:

- Controllers handle HTTP requests/responses.
- Services contain business logic.
- DTOs handle request validation.
- Guards handle authentication and authorization.
- Prisma handles database access.
- Modules organize domain functionality.
- Common utilities should contain genuinely reusable functionality.

Recommended backend modules:

- AuthModule
- UsersModule if required
- VehiclesModule
- PrismaModule
- Common/shared functionality where justified

Requirements:
- JWT authentication
- CUSTOMER and ADMIN roles
- PostgreSQL + Prisma
- Proper validation
- Consistent error handling
- No business logic inside controllers
- No duplicated authorization logic
- No unnecessary abstraction

Inspect the existing implementation first.

Do not create duplicate modules or files.

Before changing anything, explain:
1. What should remain unchanged
2. What should be refactored
3. What should be added
4. Why each change is necessary

## Prompt 3 — Database and Prisma

Review the existing Prisma schema for DriveStock.

The system requires these core entities:

User:
- id
- email
- passwordHash
- role
- createdAt
- updatedAt

Vehicle:
- id
- make
- model
- category
- price
- quantity
- createdAt
- updatedAt

Purchase:
- id
- userId
- vehicleId
- quantity or purchase quantity if required
- priceAtPurchase
- createdAt

Requirements:
- User email must be unique.
- Vehicle must have a unique ID.
- Price must be positive.
- Quantity cannot be negative.
- User and Purchase must have a proper relationship.
- Vehicle and Purchase must have a proper relationship.
- Purchase must retain the price at the time of purchase.
- Use appropriate database constraints.
- Use enums for roles if appropriate.

Inspect the current schema before modifying it.

Do not destroy existing data or reset the database.

Generate the minimal Prisma schema changes necessary.

Then explain the migration that should be created and any potential
data integrity concerns.

## Prompt 4 — Authentication

This is particularly important for the assessment.
Implement authentication using strict TDD.

Do NOT implement the authentication logic first.

Start by writing meaningful failing tests for:

1. Successful customer registration
2. Duplicate email registration
3. Invalid email
4. Invalid password input
5. Password is stored hashed and never plaintext
6. Successful login
7. Incorrect password
8. Login with unknown email
9. JWT is returned after successful login

Use Jest.

First:
- Write the tests.
- Run the tests.
- Show which tests fail and why.

Only after the failing state is established:
- Implement the minimum required functionality.
- Run the tests again.
- Refactor only after the tests pass.

Use:
- bcrypt for password hashing
- JWT for authentication
- DTO validation
- Appropriate NestJS guards

Do not weaken or delete tests merely to make them pass.

Keep the implementation clean and production-oriented.

## Prompt 5 — Role-Based Authorization

Now implement JWT authentication and role-based authorization for
DriveStock.

Requirements:

Roles:
- CUSTOMER
- ADMIN

Protected endpoints must require a valid JWT.

Admin-only endpoints:
- POST /api/vehicles
- PUT /api/vehicles/:id
- DELETE /api/vehicles/:id
- POST /api/vehicles/:id/restock

Customer functionality:
- Browse inventory
- Search vehicles
- Purchase available vehicles

Implement authorization on the backend.

IMPORTANT:
Frontend hiding a button is NOT authorization.

The backend must reject unauthorized requests even if the user manually
calls the API using Postman, curl, Swagger, or browser developer tools.

Write tests before implementation for:
- No token
- Invalid token
- Valid customer token
- Valid admin token
- Customer accessing admin endpoint
- Admin accessing admin endpoint

Use NestJS guards/decorators cleanly.

Do not duplicate role-checking logic across controllers.

## Prompt 6 — Vehicle APIs

Implement the DriveStock vehicle management APIs using TDD.

Required endpoints:

POST /api/vehicles
GET /api/vehicles
GET /api/vehicles/search
PUT /api/vehicles/:id
DELETE /api/vehicles/:id

Before implementation, write failing tests for the important behaviors.

Vehicle fields:
- make
- model
- category
- price
- quantity

Validation:
- make cannot be empty
- model cannot be empty
- category cannot be empty
- price must be greater than zero
- quantity must be zero or greater

Authorization:
- GET endpoints require authentication if that matches the existing
  project design.
- Create/update/delete are ADMIN only.

Handle:
- Vehicle not found
- Invalid ID
- Invalid input
- Unauthorized access
- Forbidden access

Use DTOs and class-validator.

Keep controllers thin and put business logic in services.

## Prompt 7 — Search and Filtering

Implement vehicle search and filtering.

Endpoint:

GET /api/vehicles/search

Supported filters:
- make
- model
- category
- minimum price
- maximum price

Requirements:
- Filters should be optional.
- Multiple filters should work together.
- Search should be case-insensitive where appropriate.
- Invalid price ranges should return a clear validation error.
- Results should only include valid inventory records according to the
  application's availability rules.
- Avoid loading the entire database into memory and filtering in
  JavaScript.
- Build the query efficiently using Prisma.

Write tests before implementation for:
1. Search by make
2. Search by model
3. Search by category
4. Search by minimum price
5. Search by maximum price
6. Combined filters
7. No matching results
8. Invalid price range

Inspect the current implementation first and modify only what is needed.

## Prompt 8 — Purchase and Inventory Safety

Implement the vehicle purchase flow using strict TDD.

Endpoint:

POST /api/vehicles/:id/purchase

A customer should be able to purchase one available vehicle.

Business rules:
1. User must be authenticated.
2. User must have CUSTOMER permissions where appropriate.
3. Vehicle must exist.
4. Vehicle quantity must be greater than zero.
5. Purchase must decrease available inventory by exactly one.
6. A Purchase record must be created.
7. Purchase must store the price at the time of purchase.
8. Quantity must never become negative.
9. If the operation fails, inventory must not be partially modified.
10. The operation should be safe against concurrent purchases.

IMPORTANT:
Do not simply:
- read vehicle
- subtract 1 in application memory
- save vehicle

That can create race conditions.

Use an appropriate PostgreSQL/Prisma transaction or atomic database
operation so that two simultaneous purchases cannot both purchase the
same final unit.

First write failing tests for:
- Successful purchase
- Vehicle not found
- Out-of-stock vehicle
- Inventory decreases by one
- Purchase record is created
- Purchase stores the correct purchase-time price
- Inventory cannot become negative
- Failed purchase does not create a purchase record
- Unauthorized request

Then implement the minimum solution required to make the tests pass.

Do not claim concurrency safety unless the implementation actually
provides it.

## Prompt 9 — TDD Tests

Implement vehicle restocking using TDD.

Endpoint:

POST /api/vehicles/:id/restock

Only ADMIN users can restock.

Requirements:
- Vehicle must exist.
- Restock quantity must be a positive integer.
- Quantity must increase correctly.
- Negative or zero restock quantities must be rejected.
- Customers must receive 403 Forbidden.
- Unauthenticated requests must be rejected.

Write failing tests first.

Then implement the minimum functionality.

Also verify that restocking does not allow invalid database states.

## Prompt 10 — Frontend

Build the DriveStock React frontend around the existing backend APIs.

Technology:
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router

Required screens:

1. Login
2. Registration
3. Customer dashboard
4. Vehicle search/filter
5. Vehicle details/card
6. Purchase interaction
7. Admin dashboard
8. Add vehicle
9. Update vehicle
10. Delete vehicle
11. Restock vehicle

Design goals:
- Professional automotive dealership appearance
- Clean typography
- Responsive layout
- Clear hierarchy
- Good spacing
- Accessible forms
- Loading states
- Error states
- Empty states
- Success feedback
- Disabled purchase button when quantity is zero

Do not use excessive animations or unnecessary visual effects.

The UI should feel like a real dealership inventory application,
not a generic CRUD demo.

Inspect the existing frontend before modifying it.

## Prompt 11 — Admin Dashboard
This is where you can add a unique but realistic feature set without violating the core requirements.
Review the DriveStock frontend and suggest 3-5 distinctive UX features
that can make the project stand out from typical CRUD dealership
projects without adding unnecessary complexity.

The features must:
- Be realistic for a dealership inventory system.
- Be implementable within the existing architecture.
- Not break the assessment requirements.
- Not require paid external APIs.
- Improve recruiter/user experience.
- Demonstrate engineering ability rather than just visual decoration.

Prioritize features such as:
- intelligent inventory status
- low-stock indicators
- purchase confirmation
- recent purchase activity
- admin inventory analytics
- advanced filtering
- meaningful empty states
- audit-friendly information

For each suggestion explain:
1. User value
2. Technical complexity
3. Database impact
4. Backend impact
5. Frontend impact
6. Whether it is worth implementing for a placement assessment

Do not implement anything yet.

## Prompt 12 — Debugging
Review the existing React application and implement meaningful frontend
tests using Vitest and React Testing Library.

Test behavior rather than implementation details.

Important scenarios:
- Login form renders correctly
- Validation errors appear
- Vehicle cards display data
- Out-of-stock vehicle disables purchase
- Search/filter interaction works
- Admin UI is shown only to admin users
- Purchase feedback is displayed
- API failure produces useful user feedback

Do not write superficial snapshot tests just to increase test count.

Tests should verify actual user-visible behavior.

Run the tests after implementation and report the results.

## Prompt 13 — Testing
Perform a security review of the DriveStock application.

Inspect:
- Authentication
- Password hashing
- JWT handling
- Authorization
- Input validation
- SQL/database access through Prisma
- CORS
- Environment variables
- Error messages
- Sensitive data exposure
- Frontend authentication handling
- Admin endpoints

Look specifically for vulnerabilities that a recruiter could discover
during a manual API test.

Do not make changes yet.

Return:
1. Critical issues
2. High-priority issues
3. Medium-priority issues
4. Low-priority improvements
5. Recommended fixes

Do not recommend unnecessary enterprise complexity.

## Prompt 14 — README and Documentation
Perform a production-oriented code review of the entire DriveStock
repository.

Review for:
- SOLID principles
- Separation of concerns
- Naming
- Duplicate logic
- Error handling
- Validation
- Security
- TypeScript quality
- NestJS conventions
- Prisma usage
- React component organization
- Accessibility
- Test quality
- Maintainability

Do not rewrite the entire application.

For every suggested change:
- Identify the file
- Explain the problem
- Explain why it matters
- Suggest the smallest appropriate fix

Do not introduce abstractions unless they provide real value.

## Prompt 15 — Deployment
Act as a strict technical recruiter reviewing DriveStock for the
provided Car Dealership Inventory System TDD assessment.

Do NOT assume features are implemented just because the README claims
they are.

Inspect the actual code and compare it against these requirements:

BACKEND:
- NestJS/Node.js
- PostgreSQL
- Authentication
- JWT
- Registration
- Login
- Protected APIs
- Vehicle CRUD
- Search/filter
- Purchase
- Inventory decrement
- Restock
- Admin authorization

FRONTEND:
- React
- TypeScript
- Tailwind
- Login
- Registration
- Vehicle dashboard
- Search/filter
- Purchase
- Disabled purchase when stock is zero
- Admin management UI
- Responsive design

TDD:
- Tests exist
- Tests cover meaningful behavior
- Purchase safety is tested
- Authorization is tested
- Red-Green-Refactor can be demonstrated

DOCUMENTATION:
- README
- Setup instructions
- API documentation
- Screenshots
- Test results
- My AI Usage
- PROMPTS.md

GIT:
- Meaningful commits
- AI co-authorship where required

Return a strict audit:

PASS:
What is genuinely complete.

FAIL:
What is missing or broken.

RISK:
What could cause rejection.

RECOMMENDED:
What should be fixed before submission.

Do not modify code yet.

## Prompt 15

Based only on the issues identified in the previous audit, create a
prioritized implementation plan.

Priority 1:
Anything that can cause the assessment to fail.

Priority 2:
Security, correctness, TDD, database, and API issues.

Priority 3:
Frontend UX and responsiveness.

Priority 4:
Visual polish and optional differentiating features.

For each task provide:
- File(s) affected
- Exact change required
- Test that should exist before the change
- Expected result
- Suggested Git commit message

Do not implement anything yet.
