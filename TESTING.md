# Testing

## Tools
| Area | Tools |
|---|---|
| Backend API, database | Vitest, Supertest, PostgreSQL, V8 coverage |
| Frontend | Vitest, Testing Library, jsdom, V8 coverage |
| CI | GitHub Actions (`.github/workflows/tests.yml`) |

Firebase and Groq are mocked, so tests need no keys and cost nothing.

## Run
Backend tests **wipe their database**. They only accept a local database whose name ends in `_test`.

```bash
createdb -h localhost -U postgres pathly_test
cd backend
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pathly_test   # for prisma generate
npm ci
npm run test:coverage

cd ../frontend
npm ci
npm run test:coverage
```
PowerShell: use `$env:DATABASE_URL="..."`. Use `TEST_DATABASE_URL` if your local password differs.

## Reports
After both suites: `pip install openpyxl reportlab && python scripts/generate_reports.py`

- `reports/Test_Case_Report.xlsx`, `reports/Bug_Report.xlsx`, `reports/Test_Execution_Report.pdf`
- `reports/coverage/backend/index.html`, `reports/coverage/frontend/index.html`
- `reports/results/baseline.json`: the final tests run against the code before fixes

The bug list is maintained inside `scripts/generate_reports.py`.

## Limits
- Tests use the `pg` adapter, not the Neon adapter used in production.
- No browser end-to-end, live Firebase, live Groq, load or device tests.
- TC-006 is marked `it.fails` for open BUG-006: it stays green while the defect exists and is reported as **Fail**.
