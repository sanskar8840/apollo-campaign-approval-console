# Apollo Campaign Approval Console

A local-only technical assignment for Vomyra that demonstrates safe voice campaign preparation using fictional prospect data, human approval, and simulated third-party integrations.

**No live endpoints, credentials, real customer data, phone calls or sends are used.**

## Technology Stack

- React and Vite — frontend dashboard
- Node.js and Express — backend REST API
- JSON fixtures — fictional ICP and Apollo prospect data
- Local Vomyra REST stub — simulated voice campaign creation
- Local Google Sheets append stub — campaign ledger
- Node.js test runner — automated backend tests

## Getting Started

Requires Node.js 20+ and npm.

```bash
npm install
npm run build
npm start
```

Open http://127.0.0.1:5000 in your browser.

For development, run the following commands in separate terminals:

```bash
npm run server
```

```bash
npm run dev
```

Open http://127.0.0.1:5173. Installing dependencies requires registry access; the running demo communicates only with localhost.

## Workflow

```mermaid
flowchart TD
    A[Fictional ICP and Apollo fixture] --> B[Check contact eligibility]
    B --> C{Eligible and not opted out?}
    C -->|No| D[Block contact]
    C -->|Yes| E[Human contact approval]
    E --> F[Create pending Vomyra mock campaign]
    F --> G[Save campaign ID using Sheets append stub]
    G --> H[Run local approval check]
    H --> I[Locally approved - no calls started]
```

## Fake Inputs and Expected Outputs

The fictional ICP targets technology companies in India with 10–200 employees and CEO or CTO roles. The local Apollo adapter reads `server/fixtures/contacts.json`. All identities and phone placeholders are fictional.

| Contact ID | Name | Role | Expected eligibility |
|---|---|---|---|
| c1 | Aarav Demo | CEO | Eligible |
| c2 | Meera Demo | CTO | Eligible |
| c3 | Priya Demo | CEO | Blocked: opted out |
| c4 | Rohan Demo | HR | Blocked: ICP mismatch |
| c5 | Neha Demo | CTO | Eligible |

### Demo Walkthrough

1. Open the dashboard. Expect five prospects, three eligible and two blocked.
2. Select Aarav and Meera and click **Create pending campaign**. The backend rechecks eligibility and invokes the local Vomyra REST stub with `start: false`.
3. Expect a generated `CMP-...` campaign ID, `pending` status and `started: false`. The same ID appears in the simulated Google Sheets ledger.
4. Click **Run approval check**. The backend revalidates contacts and updates the local status to `approved_locally`. The ledger is updated and no voice calls are started.
5. Click **Test opted-out contact**. Expect HTTP 403 and the message `Priya Demo: Opted out`. No new campaign or ledger row should be created.
6. Refresh or restart the application. The campaign ID and ledger should remain in `server/data/state.json`.

Only one pending campaign is allowed at a time. Complete its local approval check before creating another campaign.

## Screenshots

### 1. Dashboard and Contact Eligibility

![Dashboard](screenshots/01-dashboard.png)

### 2. Campaign Approval and Google Sheets Ledger

![Campaign and ledger](screenshots/02-campaign-and-ledger.png)

### 3. Pending Campaign

![Pending campaign](screenshots/03-pending-campaign.png)

### 4. Failure Case — Opted-out Contact Rejection

![Opted-out contact rejection](screenshots/04-failure-case.png)

## Architecture and API Contracts

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/overview` | Retrieve ICP, prospects, campaigns and ledger |
| POST | `/api/campaigns` | Create a pending campaign using approved contact IDs |
| POST | `/api/campaigns/:id/approve` | Run the local approval check |

Example campaign creation request body:

```json
{"approvedContactIds":["c1","c2"]}
```

### Apollo Adapter

Reads fictional prospect search results from a local fixture. It simulates the input from Apollo and is not a live MCP client.

### Vomyra REST Adapter

Implements a local subset of the documented campaign creation contract, including `phone_number`, `leads`, `start`, `data.campaign.id`, `status` and `started`. Fictional phone placeholders intentionally do not satisfy live phone-number requirements. Campaigns are created with `start: false`. Local approval is an application-specific state, not a Vomyra API status. No start endpoint exists.

### Google Sheets Adapter

Simulates the connected-tool `values.append` operation, including spreadsheet ID, range, RAW input option, row-major values and an update receipt. It saves campaign IDs and ledger records locally rather than connecting to a real Google account. This is the stub-only interpretation of the assignment's connected-tool requirement.

### Local Persistence

Campaigns and ledger rows are committed together using an atomic local JSON file rename. Data is stored in `server/data/state.json`. This is a single-process demo, not a multi-user production database.

## Testing

```bash
npm test
```

Five dependency-free Node tests passed in the original development environment (Node 22), covering ICP eligibility, pending campaign creation, durable campaign ID and ledger storage, local approval, blocked contacts, malformed selections, pending campaign conflict and prevention of live starts.

The React and Express application was subsequently run locally. Manual screenshots demonstrate contact selection, pending campaign creation, local approval, ledger updates and opted-out contact rejection.

### Manual Failure Test (PowerShell)

With the server running:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/campaigns -ContentType 'application/json' -Body '{"approvedContactIds":["c3"]}'
```

Expected result: HTTP 403, with no new campaign or ledger row.

## Safety and Scope

- All contact data is fictional.
- Opted-out contacts are blocked by backend validation as well as the UI.
- Campaigns remain pending until the local approval check.
- Local approval never initiates calls or sends.
- No external API credentials or live endpoints are required.
- All third-party operations are simulated locally.

## Reset Demo Data

Stop the server, delete `server/data/state.json` if it exists, and restart. No external data is affected.

## References

- [Vomyra MCP](https://vomyra.com/mcp) — alternative integration; REST chosen for this demo
- [Vomyra Create Campaign API](https://docs.vomyra.com/docs/api-reference/campaigns/create)
- [Apollo MCP](https://docs.apollo.io/docs/apollo-mcp)
- [Google Sheets values.append API](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append)

## Author

Sanskar Yadav — Vomyra internship technical assignment.
