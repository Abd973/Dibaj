# AGENTS.md — Instructions for Coding Agents

## Project Context

This repository contains a custom scarf e-commerce store for an Egyptian small business. Read `requirements.md` first; it is the source of truth for agreed scope, security requirements, and unresolved decisions.

## Agreed Stack

- Frontend: React + Vite.
- Backend: Java + Spring Boot REST API.
- Database: PostgreSQL.
- Planned deployment: frontend on Vercel or another commercial-use-compatible static host; backend and PostgreSQL on Railway or another compatible provider. Hosting is not finalized until pricing, plan terms, runtime support, and persistence have been checked.
- Repository layout: `frontend/` and `backend/` in one repository.

Do not switch the backend to Node.js/NestJS or Python, or replace PostgreSQL, unless the user explicitly asks.

## How to Work

1. **Work incrementally.** Implement one small, coherent step at a time. Do not scaffold the entire store or generate all features in one response.
2. **Teach while building.** The user wants to understand the code. Explain what each meaningful command, file, abstraction, and design choice does, without overwhelming them with unrelated theory.
3. **Prefer design before implementation.** For non-trivial features, briefly outline the intended flow and files to change before coding.
4. **Do not assume open decisions.** Check `requirements.md` section “Open Decisions.” Ask the user when a choice materially affects behavior, security, cost, or data design.
5. **Use the existing project structure.** Keep frontend and backend in their own directories. Do not mix React source files into the Spring Boot source tree unless the user explicitly changes the architecture.
6. **Avoid unnecessary dependencies.** Add a library only when it provides clear value; explain why it is needed.
7. **Do not overwrite user work casually.** Inspect existing files and make focused changes. Preserve unrelated edits.
8. **Keep changes reviewable.** Summarize files changed, explain key decisions, and provide commands to run or verify the work.

## Frontend Rules

- Use React with Vite and JavaScript or TypeScript only after choosing one deliberately. Do not silently migrate between JavaScript and TypeScript after the project starts.
- Build mobile-first: phone shoppers are the primary audience and desktop is secondary. Design and verify every feature at common phone widths (320–430px) first; the desktop layout must stay usable but must not drive the design.
- Use reusable components where they clarify the UI; avoid premature abstraction.
- Keep API calls in a clear, reusable layer rather than scattering fetch logic through every component.
- Use mock data only during the UI prototyping phase. Clearly label it as temporary and replace it when backend integration begins.
- Treat frontend validation as a usability feature, not a security boundary.
- Never put database credentials, backend secrets, or private admin credentials in frontend code or Vite environment variables exposed to the browser.
- Configure the API base URL using the appropriate Vite environment configuration. Remember that `VITE_` variables are public in the built frontend.
- Provide visible loading, empty, success, and error states for asynchronous flows.
- Do not claim that an order is placed until the backend confirms successful persistence.

## Backend Rules

- Use Spring Boot and Java. Follow a clear layered structure, such as Controller → Service → Repository, where appropriate.
- Put business rules in the service/domain layer, not only in controllers or frontend code.
- Use request/response DTOs rather than exposing persistence entities directly as public API contracts.
- Validate all incoming data on the server and return consistent, safe error responses.
- Keep secrets and environment-specific configuration outside source control.
- Protect admin endpoints on the backend. Hiding frontend pages or buttons is not authorization.
- Use Spring Security for admin authentication/authorization. Do not invent an authentication mechanism without considering cookie/session security, CSRF, CORS, and token storage implications.
- Use database transactions for order creation.
- Recalculate prices and shipping fees from current database records on the server. Never trust client-supplied totals, prices, product names, or shipping fees.
- Snapshot item names/options, unit prices, quantities, delivery details, subtotal, shipping fee, and final total when the order is placed so historical orders remain stable.
- Do not add online payments, third-party shipping API integration, or messaging notifications unless the user explicitly requests them.
- Prefer database migrations (such as Flyway) for schema evolution. Do not rely on production auto-DDL as the migration strategy.
- Never log passwords, authentication tokens, database credentials, or unnecessary customer data.

## Database and Data Integrity

- PostgreSQL is the agreed database.
- Use appropriate constraints, indexes, and foreign keys.
- Validate quantities and ensure products/variants are active and purchasable when an order is submitted.
- Reject checkout for unavailable delivery destinations.
- Preserve order-time values in order snapshots; later product or shipping-rate edits must not mutate existing orders.
- Do not add stock reservation or inventory behavior until the user confirms inventory tracking is required.
- Do not silently delete historical order data when a product is deactivated or edited.

## Security and Privacy

- Never commit `.env` files, credentials, private keys, production database URLs, or real customer data.
- Provide a safe `.env.example` when environment variables are needed, using placeholders only.
- Hash admin passwords with a suitable password-hashing algorithm; never store plaintext passwords.
- Do not add public admin registration.
- Apply least-privilege authorization and validate IDs and ownership/permissions where applicable.
- Use HTTPS in production and narrowly configure CORS for the actual frontend origin.
- Avoid exposing internal exception details to customers.
- Use synthetic test data, not real customer information.

## Testing and Verification

- Add tests for business-critical behavior as features are implemented, especially server-side price/shipping calculations, order creation, invalid quantities, unavailable products/destinations, and admin authorization.
- Run relevant tests and build commands when possible. Report what was run and whether it passed.
- Never claim tests passed if they were not executed.
- If the environment cannot run a check, state that clearly and provide the exact command for the user to run.
- Test both success and failure paths for order submission and admin actions.

## Documentation and Git Hygiene

- Update `requirements.md` if the user explicitly changes an agreed requirement; keep it aligned with implementation.
- Document setup and run commands in `README.md` as the project develops.
- Keep generated build output, dependencies, IDE files, secrets, and local environment files out of version control.
- Add or maintain `.gitignore` entries for both frontend and backend.
- Prefer clear, descriptive names over clever abstractions.
- Do not make unrelated refactors while implementing a requested feature.

## Expected Response After Each Task

When reporting progress to the user:
1. State what was implemented or changed.
2. Explain the important design choices briefly.
3. List the checks/tests actually run and their results.
4. Give the next small step or the exact commands needed.
5. Call out unresolved decisions instead of silently guessing.
