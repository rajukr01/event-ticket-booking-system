# Test report — executed in the build environment

Date: 2026-12-12

## Environment

- Runtime: Node.js 22.16.0
- npm: 10.9.2
- Backend TypeScript compiler: 5.9.3
- Backend test runner: Jest 29.7
- Prisma packages in the project manifest and lockfile: `prisma` 6.2.1 and `@prisma/client` 6.2.1
- Test execution used the dependency tree included in the uploaded Windows project archive. Installed dependencies are intentionally not included in the delivered ZIP.

## Backend unit tests

Command executed:
```bash
node node_modules/jest/bin/jest.js --coverage --runInBand --forceExit
```

Result:
- Test suites: **4 passed, 0 failed**
- Tests: **30 passed, 0 failed**
- Snapshots: 0

Coverage:
| Metric | Result |
|---|---:|
| Statements | 75.73% |
| Branches | 69.92% |
| Functions | 84.00% |
| Lines | 81.56% |

Coverage is meaningful but not yet a claim of complete coverage. Add route-level integration tests and additional boundary/concurrency tests before final submission.

## Backend TypeScript build check

Command executed:
```bash
node node_modules/typescript/bin/tsc --noEmit
```

Result: **Passed** (no TypeScript diagnostics).

## Frontend TypeScript build check

Command executed:
```bash
node node_modules/typescript/bin/tsc -b
```

Result: **Passed** (no TypeScript diagnostics).

## Frontend bundle and frontend unit test limitation

The full Vite bundle and Vitest run could not complete in this Linux verification environment because the uploaded archive's `node_modules` contained Windows platform packages and did not contain Rollup's Linux optional binary `@rollup/rollup-linux-x64-gnu`.

This is an environment/dependency-platform limitation, not a reported application test failure. The delivered ZIP excludes `node_modules`. On the target Windows machine, run `npm ci` inside `frontend/` to install platform-matching dependencies, then run:
```bash
npm test
npm run build
```

The GitHub Actions workflow also performs a fresh Linux dependency installation and frontend build.

## Prisma schema/client generation limitation

Prisma's schema validation/client generation was not executed in this environment because the Prisma CLI attempted to download its schema engine and external network access was unavailable. Run these commands on the target machine:
```bash
cd backend
npm ci
npx prisma generate
npx prisma db push
```

## Important

This report records the checks actually executed. Re-run the commands after any further code changes and replace/update this report with the resulting output before final submission.

## Additional Local Verification — Windows

Date: 2026-12-13

### Backend Tests
- Framework: Jest
- Test suites: 4 passed
- Tests: 30 passed, 0 failed
- Statements coverage: 75.73%
- Branch coverage: 69.92%
- Functions coverage: 84.00%
- Lines coverage: 81.56%

### Frontend Tests
- Framework: Vitest 3.2.7
- Test files: 1 passed
- Tests: 2 passed, 0 failed

### Frontend Production Build
- TypeScript compilation: Passed
- Vite production build: Passed
- Modules transformed: 2006
- Build time: 3.88 seconds

Note: Prisma database initialization and full application
integration testing still require separate verification.
