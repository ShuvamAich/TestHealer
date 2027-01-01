# TestPilot AI — Revised Project Plan and Software Test Plan

## Project overview

**Project:** TestPilot AI\
**Description:** An autonomous QA and self-healing platform that
executes UI/API tests, investigates failures using specialised AI
agents, proposes code fixes, validates those fixes, and creates GitHub
pull requests for human review.

### Objectives

1.  Execute UI and API tests against a real application.
2.  Detect and classify test failures.
3.  Investigate application code using specialised agents.
4.  Identify probable root causes with traceable evidence and confidence
    scores.
5.  Generate minimal code fixes for genuine application defects.
6.  Validate proposed fixes through deterministic checks and automated
    tests.
7.  Create GitHub pull requests containing the fix and investigation
    evidence.

**Core principle:** The system must not simply make failing tests pass.
It must distinguish application defects from test defects, environment
failures, contract changes, flaky tests, and unknown failures.

## 1. Proposed technology stack

  Layer                     Technology
  ------------------------- ---------------------------------------------------------
  Application backend       Medusa (Node.js / TypeScript)
  Frontend                  Next.js / React
  Database                  PostgreSQL
  Cache / message broker    Redis, where required
  API automation            Playwright APIRequestContext
  UI automation             Playwright
  Test framework            TypeScript
  AI orchestration          Python + LangGraph
  Agent output validation   Pydantic
  Code retrieval            ripgrep + AST + dependency index
  API contracts             OpenAPI
  Containerisation          Docker + Docker Compose
  CI/CD                     GitHub Actions
  Version control           GitHub
  PR automation             GitHub API
  Test reporting            Playwright HTML / JSON reports, traces, screenshots, videos
  LLM                       Pluggable model provider; evaluate local Ollama support

The application and test automation remain in TypeScript. Agent
orchestration is implemented in Python. Playwright Test is the deterministic
test execution engine. Playwright MCP is an agent-facing browser investigation
tool, not a replacement for the test runner.

## Part A --- Implementation plan

## Phase 1 --- Application setup and environment foundation

**Objective:** Establish a real application that can be tested,
debugged, and modified by the platform.

### Activities

-   Fork or clone the Medusa backend and storefront.
-   Understand the existing application architecture.
-   Configure PostgreSQL.
-   Configure Redis if required by the selected Medusa setup.
-   Configure local storage.
-   Configure a mock payment provider.
-   Configure test users and customer accounts.
-   Establish Docker Compose configuration.
-   Create repeatable database migrations and seed scripts.
-   Establish local development configuration.
-   Establish application startup and shutdown scripts.

### Application functionality

  Feature             Functionality
  ------------------- ------------------------------------------
  Product catalogue   Product listing, details, variants
  Search              Search and filter products
  Authentication      Customer registration and login
  Cart                Add, remove, and update products
  Checkout            Address, shipping, and order creation
  Discounts           Promotion and coupon application
  Inventory           Stock availability and updates
  Orders              Order creation and order history
  Admin               Product, inventory, and order management

### Deliverables

-   Running application.
-   Docker Compose environment.
-   Database schema and seed data.
-   Mock payment integration.
-   Application architecture documentation.
-   Environment setup documentation.

### Acceptance criteria

-   Application can start from a clean environment.
-   Database can be created and seeded automatically.
-   Frontend can communicate with backend.
-   REST endpoints are accessible.
-   Business workflows work without manual intervention.
-   Application can run in a GitHub Actions environment.

## Phase 2 --- Playwright automation framework

**Objective:** Build a maintainable automation framework capable of
testing the application independently of the AI system.

### Activities

**Framework architecture** - Configure Playwright with TypeScript. -
Implement Page Object Model where appropriate. - Create reusable
fixtures. - Implement test data management. - Implement API request
fixtures. - Implement authentication fixtures. - Implement environment
configuration. - Implement test tagging and execution configuration. -
Implement retry and timeout policies. - Implement test isolation.

**UI automation** - Product catalogue tests. - Product detail tests. -
Authentication tests. - Cart tests. - Checkout tests. - Discount
tests. - Order management tests. - Admin functionality tests.

**API automation** - REST API CRUD tests. - Positive and negative
tests. - Request and response schema validation. - Authentication and
authorisation tests. - Business rule validation. - Database state
verification where appropriate.

**Reporting** - HTML report. - JSON test execution report. - Screenshots
on failure. - Playwright traces. - Request and response information. -
Execution logs.

### Deliverables

-   Playwright framework.
-   Reusable fixtures.
-   UI test suite.
-   API test suite.
-   Test data management utilities.
-   Execution and reporting documentation.

### Acceptance criteria

-   Tests can run independently.
-   Test data is isolated.
-   Failed tests generate useful debugging evidence.
-   Tests can execute in headless CI environments.
-   Reports can be consumed programmatically by the AI system.



## Phase 2A — Playwright engineering standards and test infrastructure

**Objective:** Establish a reliable, scalable and diagnosable Playwright
framework that follows modern Playwright practices and provides high-quality
evidence to TestPilot AI.

### Framework design and coding standards

- Use Playwright Test with TypeScript.
- Use `defineConfig` for local and CI settings. Validate the storefront and
  API URLs and required environment variables before the suite runs. Supply
  credentials through local environment files or CI secrets.
- Organise tests by business capability and test layer.
- Use page objects for complex pages and reusable components for shared UI
  such as the cart summary. Keep business assertions in the test so the
  expected outcome is clear.
- Prefer accessible locators: `getByRole`, `getByLabel`, `getByText` where
  unambiguous, and `getByTestId` where a stable test contract is needed.
- Prefer user-facing locators over brittle CSS and XPath selectors.
- Require locator uniqueness for important interactions.
- Use web-first assertions such as `toBeVisible`, `toHaveText`,
  `toHaveURL` and `toHaveValue`.
- Rely on Playwright actionability checks and auto-waiting.
- Do not use fixed sleeps (`waitForTimeout`) as normal synchronisation.
  Use explicit, meaningful conditions when the application requires them.
- Keep tests independent and safe to run in any order.

### Fixtures, test data, and cleanup

- Declare fixture dependencies explicitly. For example, an authenticated API
  client depends on a test account, and a cart fixture depends on that client
  when the scenario requires a signed-in shopper.
- Use stable seed data for catalogue reads and API-based factories for
  mutable data. Give each test attempt its own accounts, carts, and orders
  as needed. Share worker fixtures only when their data is read-only or
  isolated to that worker.
- Give the fixture that creates a resource responsibility for cleaning it
  up. Track created IDs and tear down test-owned data even if setup only
  partly succeeds or an assertion fails. Use a disposable test database for
  resources the application cannot safely delete through its APIs.
- Report cleanup errors with the affected test and resource identifiers.
  Preserve the original failure and its evidence when teardown also fails.

### Parallel execution and retries

- Enable parallel execution for independent tests.
- Configure worker counts according to CI resources and application capacity.
- Use unique data per test or worker to prevent cross-test interference.
- Use a fresh browser context for each UI test. Scope any reused
  authentication state to the test or its isolated worker account.
- Use projects for selected browsers and device profiles when coverage expands.
- Introduce sharding across GitHub Actions jobs only when suite duration
  justifies it.
- Use retries sparingly in CI and record first-attempt failures separately
  from retry outcomes.
- Treat a test that passes only on retry as a flaky-test signal, not a clean
  pass.
- Do not increase timeouts or retries to conceal product or test defects.
- Control concurrency for tests that mutate shared backend resources.

### Network interception and controlled service behaviour

Use Playwright `page.route`, `browserContext.route` and `route.fulfill`
for deterministic frontend scenarios, including:

- HTTP 4xx and 5xx responses.
- Delayed responses and request timeouts.
- Empty result sets.
- Malformed or unexpected response payloads.
- Authentication expiry and unauthorised responses.
- Rate limiting.
- Rare edge cases that are difficult to trigger reliably.

Keep real-backend integration and end-to-end tests as a separate suite.
A mocked frontend test proves frontend behaviour for a controlled response;
it does not prove that the real backend works.

Do not introduce a separate mock-server product in the initial version.
Playwright route interception is sufficient for most browser tests.
Consider WireMock or MockServer later if stateful downstream-service mocks
must be shared by multiple clients or test frameworks.

### API automation practices

- Use Playwright `APIRequestContext` for direct REST API testing.
- Reuse API fixtures for authentication, headers, setup and cleanup.
- Validate response status, schema, headers and business meaning.
- Test positive, negative, boundary, authorisation and data-integrity cases.
- Verify persisted state through supported APIs or controlled database
  assertions where appropriate.
- Keep tests independent and avoid assuming execution order.
- Capture request/response metadata for failed API tests, while redacting
  credentials and sensitive values.

### Reporting and failure evidence

Configure Playwright reporters to produce:

- HTML report for human review.
- JSON report for deterministic machine consumption.
- JUnit XML if useful for CI integrations.
- Trace archives, preferably retained on failure or first retry.
- Screenshots on failure.
- Videos on failure where their diagnostic value justifies storage.
- Browser console errors.
- Failed request metadata and selected response details.
- Test duration, retry count, worker, project and environment metadata.

Use separate artifact paths for each run, project, and attempt so parallel
tests and retries cannot overwrite each other's evidence.

Create an evidence collector that normalises these outputs into a common
failure record. The collector should link to large artifacts rather than
embedding every trace, screenshot or payload into an LLM prompt.

### Visual regression testing

- Use Playwright screenshot assertions (`toHaveScreenshot`) for approved
  visual baselines.
- Cover high-value pages, components and workflows rather than snapshotting
  every page indiscriminately.
- Establish consistent browser, operating system, fonts, viewport, locale,
  timezone, colour scheme and data before capturing baselines.
- Mask or stabilise dynamic content such as timestamps, rotating banners,
  random identifiers and animations.
- Configure pixel-difference thresholds deliberately and document why they
  are appropriate.
- Store approved baselines with version control and a review process.
- Generate actual, expected and diff images for failed comparisons.
- Never update a baseline automatically just to turn a failed test green.
- Treat baseline updates as reviewed changes, not agent-generated repairs
  unless a human explicitly approves the new expected appearance.

### Accessibility and responsive coverage

- Add axe-core checks for important journeys and representative pages.
- Test keyboard navigation, focus visibility, labels, accessible names and
  common accessibility violations.
- Add selected viewport/device projects for responsive layouts.
- Keep accessibility failures distinct from pixel-level visual differences.

### Playwright MCP integration

Playwright MCP is an agent tool for interactive browser inspection. It is
not the primary test execution engine.

Use MCP selectively when an agent needs to:

- Inspect the live DOM/accessibility snapshot after a locator failure.
- Discover candidate locators after a UI change.
- Reproduce a browser issue interactively.
- Inspect an unfamiliar workflow or state that is unclear from artifacts.
- Gather additional browser evidence during investigation.

The deterministic Playwright Test runner remains responsible for executing
tests and validating any proposed change. MCP observations must be converted
into a proposed locator or diagnosis, then verified by deterministic tests.

MCP browser access must be restricted to a controlled test environment with
synthetic data. Do not expose production sessions, credentials or sensitive
customer information. Avoid unrestricted browser-side code execution for
agents.

### Deliverables

- Playwright configuration and coding standards.
- Reusable fixtures and test-data factories.
- UI, API and integration test suites.
- Parallel execution and CI retry policy.
- Network interception examples and mock-response utilities.
- HTML, JSON and trace-based reporting.
- Evidence collector and normalised failure schema.
- Visual baseline management process.
- Optional Playwright MCP investigation adapter.

### Acceptance criteria

- Tests pass individually and in parallel using the same fixtures in local
  and CI environments.
- No routine fixed sleeps are used for synchronisation.
- Parallel runs do not corrupt shared test data.
- A test that fails after creating data runs fixture teardown and retains its
  original failure details.
- Retry-only passes are visible as flaky signals.
- Mocked and real-backend tests are clearly separated.
- Failures produce machine-readable reports and useful artifacts.
- Visual baselines cannot be silently rewritten by the repair agent.
- MCP can inspect the test application without replacing deterministic
  test execution.


## Phase 3 --- CI/CD integration

**Objective:** Automate application startup, test execution, and
evidence collection.

### Activities

Create GitHub Actions workflows for: 1. Pull request execution. 2. Push
execution. 3. Scheduled regression execution. 4. Manual execution.

The workflow should: - Check out the repository. - Install
dependencies. - Start PostgreSQL and Redis. - Build and start the
application. - Execute database migrations and seed data. - Run health
checks. - Execute Playwright tests. - Collect reports and execution
evidence. - Upload artifacts. - Clean up the environment.

### Deliverables

-   GitHub Actions workflows.
-   Docker-based test environment.
-   Automated test execution.
-   Test result artifacts.
-   CI execution documentation.

### Acceptance criteria

-   CI can build the environment from scratch.
-   Tests execute without manual intervention.
-   Failure artifacts are retained.
-   Test results are available to downstream AI workflows.
-   Environment failures can be distinguished from application failures.

### Free hosting and CI

- **Automated testing.** Use GitHub Actions to start Medusa, the Next.js
  storefront, and PostgreSQL for each test run. Apply migrations and seed
  test data before running Playwright. Keep the runs and evidence storage
  within the private repository owner's included usage. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- **Optional shared demo.** Use one Oracle Cloud Always Free Ampere A1 VM
  to run the storefront, Medusa API and Admin, and PostgreSQL with Docker
  Compose. The free allocation is up to 2 OCPUs and 12 GB RAM. Verify
  capacity and current limits before provisioning. Oracle may reclaim idle
  instances. [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
- **Optional storefront hosting.** Vercel Hobby can host the Next.js
  storefront for personal or non-commercial use. Medusa and PostgreSQL
  still need a separate host. [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- **Backend sizing.** Prefer the VM for the hosted demo. Render's free web
  service has 512 MB RAM and spins down after 15 minutes of inactivity.
  Medusa recommends at least 2 GB RAM for self-hosting. [Render pricing](https://render.com/pricing) · [Render free tier](https://render.com/docs/free) · [Medusa deployment guide](https://docs.medusajs.com/learn/deployment/general)

## Phase 4 --- Codebase indexing and retrieval system

**Objective:** Give AI agents reliable access to relevant application
code without loading the entire repository into their context.

### Activities

Develop a Codebase Indexer.

  Index              Information
  ------------------ -------------------------------------------
  Frontend index     Components, pages, hooks, API clients
  Backend index      Routes, controllers, services, modules
  Database index     Models, migrations, relationships
  Test index         Playwright tests, fixtures, test helpers
  API index          Endpoints, methods, schemas
  Dependency index   Imports and relationships between modules

**Retrieval capabilities** - File search. - Function and class search. -
API route lookup. - Component lookup. - Dependency lookup. -
Test-to-application mapping. - OpenAPI specification lookup. - Git diff
inspection.

Use ripgrep and AST-based indexing initially. Semantic retrieval and a
vector database are optional future enhancements, not prerequisites.

### Indexing strategy

-   Generate the index for a specific Git commit SHA.
-   Cache the index against the commit.
-   Rebuild or incrementally update it when source code changes.
-   Ensure retrieved code matches the commit being investigated.
-   Return file paths and line ranges wherever possible.

### Deliverables

-   Codebase indexer.
-   Retrieval service.
-   Dependency mapping.
-   Search utilities.
-   Repository context retrieval API.

### Acceptance criteria

-   Agents can locate relevant files from natural-language failure
    descriptions.
-   Search results can be traced to real repository files.
-   Retrieved files correspond to the correct commit.
-   Search does not require loading the entire codebase into the LLM
    context.

## Phase 5 --- Agent architecture and orchestration

**Objective:** Implement the multi-agent workflow using LangGraph.

### Main graph

The main supervisor controls the overall workflow. Its responsibilities
include: - Receiving execution results. - Classifying failures. -
Selecting appropriate investigation agents. - Aggregating findings. -
Routing to validation and repair. - Managing retries. - Handling
escalation.

### Initial specialist agents

**1. Frontend Analysis Agent** - Inspect React/Next.js components. -
Inspect frontend state management. - Investigate rendering and
interaction failures. - Trace frontend API calls. - Identify likely UI
defects.

**2. Backend Analysis Agent** - Inspect REST routes and services. -
Investigate business logic. - Analyse API responses. - Inspect database
interactions. - Identify backend defects.

**3. Integration Analysis Agent** - Investigate frontend/backend
interactions. - Compare API requests and responses. - Inspect data
flow. - Identify contract mismatches. - Investigate cross-layer
failures.

Database analysis can initially be a capability of the Backend Agent. It
can become a dedicated subgraph when its responsibilities justify the
separation.

### Additional specialist subgraphs and capabilities

The supervisor should route only relevant specialists for a given failure.
Do not fan out to every agent for every failure.

**Visual Testing Subgraph**
- Collects current screenshots and approved baselines.
- Uses deterministic screenshot comparison to identify changed regions.
- Uses a vision-capable model to interpret the difference images when needed.
- Correlates affected regions with DOM elements, component structure,
  frontend source and the Git diff.
- Classifies differences as likely regression, intentional change,
  environment/rendering noise or uncertain.
- Produces evidence and a proposed repair hypothesis.
- Requires deterministic visual and functional revalidation after a patch.

**Locator Healing capability**
- Can be implemented within Frontend Analysis initially, with a clear
  specialist workflow boundary.
- Uses Playwright MCP to inspect the live page and accessibility snapshot
  when a locator fails.
- Compares the original locator's intent with candidate elements.
- Checks role, accessible name, page/workflow context, uniqueness and
  relevant frontend source changes.
- Proposes a locator update only when semantic equivalence is supported.
- Runs the failed test and related regression tests before a PR is eligible.

**Codebase Analysis Subgraphs**
- Frontend: components, pages, hooks, state and styling.
- Backend: routes, services, business logic and modules.
- Integration: API contracts, request/response mapping and cross-layer flow.
- Database analysis can initially remain a Backend capability and become
  independent when justified.

Use conditional sequential investigation for obvious single-layer failures.
Use parallel fan-out/fan-in when independent hypotheses span multiple layers,
such as a checkout flow involving UI, API, backend and persistence.

### Agent context and communication controls

- Retrieve only relevant files; do not send the whole repository to agents.
- Start with a small relevant file set and expand retrieval only when evidence
  requires it.
- Give each specialist an isolated task context.
- Exchange concise structured findings, evidence references and hypotheses.
- Keep natural language for explanations, but use Pydantic-validated
  structures for workflow handoffs.
- Attach commit SHA and file/line references to findings.
- Detect contradictory specialist conclusions and route them for further
  investigation rather than arbitrarily selecting one.

### Additional agents / graph nodes

**Failure Analysis Agent** Classifies failures into: - `PRODUCT_BUG` -
`TEST_BUG` - `ENVIRONMENT_FAILURE` - `CONTRACT_CHANGE` - `FLAKY_TEST` -
`UNKNOWN`

**Code Repair Agent** - Generates a minimal patch. - Explains proposed
modifications. - Avoids unrelated changes. - Does not remove assertions
merely to make tests pass.

**Validation Agent** - Validates the patch. - Runs static checks. - Runs
targeted tests. - Runs regression tests. - Reports validation results.

### Orchestration design

Use: - LangGraph `StateGraph` for the main workflow. - Subgraphs for
specialist agents. - Conditional edges for routing. - `Send` API for
parallel investigations when needed. - Reducers to aggregate parallel
results. - Checkpointing for recoverable workflows. - Interrupts for
human approval.

### Agent communication

Use natural language for reasoning and explanations, but structured
Pydantic models for exchanging findings and decisions.

### Deliverables

-   Main LangGraph supervisor.
-   Specialist subgraphs.
-   Failure classification workflow.
-   Shared state definitions.
-   Agent communication schemas.
-   Checkpointing and retry mechanisms.

### Acceptance criteria

-   Supervisor can select the appropriate agents.
-   Agents can investigate code independently.
-   Parallel investigations can be aggregated.
-   Invalid agent outputs are rejected.
-   Insufficient evidence leads to retry or escalation.
-   Workflow state can be recovered after interruption.

## Phase 6 --- Agent validation, evaluation, and confidence scoring

**Objective:** Ensure agent findings are reliable enough to be used for
code repair.

### A. Output validation

Use Pydantic to validate: - Required fields. - Allowed status values. -
Confidence ranges. - File references. - Evidence references. - Missing
evidence. - Agent identity. - Output completeness.

### B. Evidence verification

Programmatically verify: - Whether referenced files exist. - Whether
referenced functions exist. - Whether API endpoints are real. - Whether
the claimed behaviour matches execution evidence. - Whether the agent's
conclusion is supported by retrieved source code.

### C. LLM-assisted evaluation

Evaluate: - Reasoning quality. - Evidence relevance. - Unsupported
assumptions. - Root-cause plausibility. - Completeness of
investigation. - Contradictions between agents.

### D. Confidence scoring

Maintain separate scores:

  -----------------------------------------------------------------------
  Score                               Meaning
  ----------------------------------- -----------------------------------
  Bug Detection Confidence            Likelihood that a genuine bug
                                      exists

  Root Cause Confidence               Confidence in the identified root
                                      cause

  Fix Confidence                      Confidence that the proposed fix
                                      addresses the root cause safely
  -----------------------------------------------------------------------

These scores must not be confused with actual validation results.

### E. Benchmark dataset

Create intentional defects and known failure scenarios with ground-truth
labels. Use these to evaluate the agents repeatedly.

### Deliverables

-   Pydantic validation models.
-   Evidence verification utilities.
-   Evaluation nodes.
-   Confidence scoring engine.
-   Benchmark dataset.
-   Evaluation reports.

### Acceptance criteria

-   Invalid agent output cannot proceed to repair.
-   Unsupported conclusions are flagged.
-   Confidence scores have traceable supporting evidence.
-   Evaluation results can be compared across model or prompt changes.
-   False positives and false negatives are measured.

## Phase 7 --- Automated debugging and self-healing

**Objective:** Allow the system to propose and apply code fixes in a
controlled environment.

### Workflow

1.  Receive validated root-cause findings.
2.  Retrieve relevant source files.
3.  Generate a minimal patch.
4.  Validate patch format.
5.  Create an isolated Git branch or worktree.
6.  Apply the patch.
7.  Run static analysis and linting.
8.  Execute the previously failing test.
9.  Execute related tests.
10. Execute the regression suite.
11. Compare results with the baseline.
12. Accept or reject the patch.

### Supported repair categories

The repair workflow should support distinct repair types:

- **Application repair:** Correct genuine frontend, backend or integration
  defects.
- **Test repair:** Correct a broken test, fixture or locator when the
  application behaviour is valid.
- **Locator healing:** Use browser evidence and Playwright MCP to identify
  a semantically equivalent replacement locator. Never select a candidate
  solely because it exists or is visually similar.
- **Visual repair:** Propose a frontend/CSS/component correction for a
  confirmed unintended visual regression. Do not simply accept the new
  screenshot as the baseline.
- **Contract repair:** Investigate whether an API contract change is
  intentional and update consumers/tests only when supported by the
  source-of-truth contract and product behaviour.

### Locator-healing verification gates

Before changing a locator, require:

1. The original locator and failed interaction are identified.
2. The current page and relevant workflow state are reproduced.
3. MCP inspection provides candidate elements and accessible information.
4. The candidate is unique or safely disambiguated.
5. The candidate has the same intended user action and business meaning.
6. Frontend source or Git diff supports the proposed mapping where possible.
7. The proposed locator is verified by the Playwright Test runner.
8. Related tests and the regression suite pass.

If semantic equivalence is ambiguous, do not auto-repair; request more
evidence or human review.

### Visual-repair verification gates

Before changing frontend code, require:

1. A reproducible visual difference against an approved baseline.
2. Stable rendering conditions and dynamic-content handling.
3. Identification of the changed region and affected component where possible.
4. Correlation with source code, styles, assets or a relevant Git change.
5. A defect hypothesis supported by evidence, not merely a pixel difference.
6. A proposed minimal patch.
7. A new screenshot comparison against the unchanged approved baseline.
8. Relevant functional, responsive and accessibility checks.

Intentional redesigns require an approved baseline update; they must not be
treated as defects simply because screenshots differ.

### Repair restrictions

The Code Repair Agent must not: - Delete tests to hide failures. -
Weaken assertions without evidence. - Bypass authentication or
authorisation. - Disable security controls. - Change unrelated
functionality. - Modify protected configuration or secrets. - Commit
directly to the main branch.

### Deliverables

-   Patch generation system.
-   Git integration.
-   Isolated repair environment.
-   Validation workflow.
-   Bounded retry mechanism.
-   Repair audit log.

### Acceptance criteria

-   Only approved files are modifiable.
-   Every patch has an explanation.
-   Failed validation prevents PR creation.
-   Regression failures are reported.
-   All changes can be traced to the original failure.

## Phase 8 --- GitHub integration and human-in-the-loop

**Objective:** Convert validated repairs into reviewable pull requests.

### Activities

-   Create GitHub branches.
-   Generate patch commits.
-   Create pull requests.
-   Attach test reports.
-   Include root-cause analysis.
-   Include confidence scores.
-   Include validation results.
-   Include changed-file summaries.
-   Request human review.

### Suggested PR structure

``` text
Title:
[AI Self-Healing] Fix incorrect checkout discount

Description:
1. Original failure
2. Failure classification
3. Root cause
4. Investigation evidence
5. Proposed fix
6. Files changed
7. Bug detection confidence
8. Root cause confidence
9. Fix confidence
10. Targeted test results
11. Regression test results
12. Remaining risks
13. Human review required
```

### Acceptance criteria

-   PR is only created after successful validation.
-   PR contains sufficient evidence for human review.
-   No automatic merge is permitted.
-   Failed or uncertain repairs are escalated instead.

## Phase 9 --- Security, reliability, and observability

**Objective:** Make the platform safe and maintainable.

### Security

-   Least-privilege GitHub permissions.
-   Separate read-only and write-capable workflows.
-   No secret exposure to LLM prompts.
-   Protected branches.
-   Restricted shell commands.
-   File modification allowlists.
-   Dependency vulnerability scanning.
-   Prompt injection protection for retrieved repository content.
-   Isolation of untrusted pull request execution.

### Reliability

-   Agent execution timeouts.
-   Bounded retries.
-   Workflow checkpointing.
-   Failure recovery.
-   API rate-limit handling.
-   LLM provider failure handling.
-   Concurrency limits.
-   Idempotent PR creation.

### Observability

Track: - Agent invocation. - Input and output. - Retrieved files. - Tool
calls. - Token consumption. - Execution duration. - Retry count. -
Confidence scores. - Validation outcomes. - Patch generation results. -
PR creation results.

### Acceptance criteria

-   Workflow can recover from supported transient failures.
-   Sensitive information is not exposed to agents.
-   All repair actions are auditable.
-   Agent execution can be monitored.
-   Untrusted repository instructions are treated as data, not trusted
    commands.

## Phase 10 --- Performance optimisation and advanced capabilities

**Objective:** Improve the platform beyond its initial self-healing
capabilities.

Potential enhancements: - Hybrid keyword and semantic code retrieval. -
Vector database for historical failures and fixes. - Historical failure
similarity search. - Flaky test detection. - Test impact analysis. -
Intelligent test selection. - Accessibility testing with axe-core. - API
security testing. - Performance testing. - Mutation testing. - Automated
test generation. - Agent evaluation dashboards. - Model comparison and
prompt optimisation. - Human feedback integration.

These should be treated as extensions after the core debugging and
repair workflow is reliable.

------------------------------------------------------------------------

# Part B --- Software test plan

The test plan covers: 1. Application API testing. 2. Application
frontend testing. 3. AI agent testing, including output validation,
reasoning evaluation, and self-healing. 4. Integration and end-to-end
testing.

## 3. API test plan

**Objective:** Verify the correctness, reliability, security, and
contract compliance of the application's REST APIs.

### API test categories

  Category         Test coverage
  ---------------- ---------------------------------------
  Functional       Correct API behaviour
  Positive         Valid requests and expected responses
  Negative         Invalid or incomplete requests
  Schema           Request/response contract
  Authentication   Login, tokens, session handling
  Authorisation    Role-based access
  Business logic   Pricing, discounts, inventory
  Data integrity   Database state and relationships
  Boundary         Empty values, maximum values, limits
  Error handling   Correct error codes and messages
  Security         Access control, input handling
  Regression       Previously fixed defects

### API test scenarios

The exact endpoint paths and payloads must be taken from the selected
Medusa version's OpenAPI specification and custom routes.

#### A. Product APIs

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  API-PROD-001            Retrieve product list   Correct product list
                                                  returned

  API-PROD-002            Retrieve product by     Correct product details
                          valid ID                returned

  API-PROD-003            Retrieve invalid        Appropriate not-found
                          product ID              response

  API-PROD-004            Search products         Matching products
                                                  returned

  API-PROD-005            Filter by category      Only matching products
                                                  returned

  API-PROD-006            Retrieve product        Correct variants
                          variants                returned

  API-PROD-007            Retrieve product with   Graceful response
                          missing optional data   

  API-PROD-008            Pagination              Correct page and result
                                                  count
  -----------------------------------------------------------------------

#### B. Authentication APIs

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  API-AUTH-001            Register with valid     Customer created
                          details                 

  API-AUTH-002            Register with existing  Duplicate rejected
                          email                   

  API-AUTH-003            Login with valid        Authentication succeeds
                          credentials             

  API-AUTH-004            Login with incorrect    Authentication rejected
                          password                

  API-AUTH-005            Access protected API    Unauthorized
                          without token           

  API-AUTH-006            Access API with expired Unauthorized
                          token                   

  API-AUTH-007            Access admin endpoint   Forbidden
                          as customer             

  API-AUTH-008            Access another          Access denied
                          customer's data         
  -----------------------------------------------------------------------

#### C. Cart APIs

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  API-CART-001            Create cart             Cart created

  API-CART-002            Add valid product       Line item created

  API-CART-003            Add invalid product     Request rejected

  API-CART-004            Update quantity         Quantity updated

  API-CART-005            Set quantity to zero    Item removed or handled
                                                  according to contract

  API-CART-006            Set negative quantity   Request rejected

  API-CART-007            Add unavailable product Correct business error

  API-CART-008            Retrieve cart           Correct cart state
                                                  returned
  -----------------------------------------------------------------------

#### D. Discount and pricing APIs

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  API-DISC-001            Apply valid promotion   Discount applied

  API-DISC-002            Apply invalid promotion Correct error

  API-DISC-003            Apply expired promotion Rejected

  API-DISC-004            Apply promotion below   Rejected
                          minimum order           

  API-DISC-005            Apply promotion twice   No duplicate discount

  API-DISC-006            Calculate discounted    Correct total
                          total                   

  API-DISC-007            Apply discount to       Correct eligibility
                          ineligible product      handling

  API-DISC-008            Remove promotion        Original pricing
                                                  restored
  -----------------------------------------------------------------------

#### E. Checkout and order APIs

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  API-ORD-001             Create order with valid Order created
                          cart                    

  API-ORD-002             Checkout with empty     Rejected
                          cart                    

  API-ORD-003             Checkout with invalid   Rejected
                          address                 

  API-ORD-004             Checkout with           Correct error
                          unavailable stock       

  API-ORD-005             Checkout with valid     Correct total
                          promotion               

  API-ORD-006             Retrieve order          Correct order
                                                  information

  API-ORD-007             Retrieve another        Access denied
                          customer's order        

  API-ORD-008             Repeat checkout request No unintended duplicate
                                                  order
  -----------------------------------------------------------------------

#### F. Inventory APIs

  ID            Test scenario                     Expected result
  ------------- --------------------------------- --------------------------
  API-INV-001   Retrieve inventory                Correct stock returned
  API-INV-002   Update inventory                  Stock updated
  API-INV-003   Update with negative stock        Rejected
  API-INV-004   Purchase available stock          Stock adjusted correctly
  API-INV-005   Purchase unavailable stock        Rejected
  API-INV-006   Concurrent purchases              No overselling
  API-INV-007   Retrieve stock for invalid item   Appropriate error

### API testing technical requirements

-   Use Playwright APIRequestContext.
-   Use reusable API fixtures.
-   Use isolated customer and admin accounts.
-   Validate response schemas.
-   Validate status codes and error structures.
-   Validate database state where appropriate.
-   Avoid dependencies between tests.
-   Clean up test-created data.
-   Capture request and response evidence on failure.

**Important:** API tests should validate actual business outcomes, not
merely HTTP status codes. A checkout returning HTTP 200 does not mean
that the order total or inventory is correct.

## 4. Frontend test plan

**Objective:** Validate the application from the user's perspective and
verify that frontend behaviour is correct.

### Frontend test categories

  Category            Test coverage
  ------------------- -----------------------------------
  Functional          UI behaviour
  Navigation          Routes and page transitions
  Forms               Input validation and submission
  Authentication      Login and registration
  Data rendering      API data displayed correctly
  Cart                Add, remove, and update
  Checkout            Complete purchase flow
  Error handling      Backend error messages
  Accessibility       Keyboard and accessibility checks
  Responsive          Desktop and mobile layouts
  Visual regression   Screenshot baselines and visual-diff analysis
  Cross-browser       Chromium, Firefox, WebKit

### Frontend test scenarios

#### A. Product catalogue

  ID            Test scenario            Expected result
  ------------- ------------------------ -----------------------------
  UI-PROD-001   Open product listing     Products displayed
  UI-PROD-002   Open product details     Correct details displayed
  UI-PROD-003   Search product           Matching products displayed
  UI-PROD-004   Apply category filter    Correct results displayed
  UI-PROD-005   Select product variant   Correct variant selected
  UI-PROD-006   Product API fails        Error state displayed
  UI-PROD-007   No search results        Empty state displayed

#### B. Authentication

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  UI-AUTH-001             Register valid customer Account created

  UI-AUTH-002             Register existing email Error displayed

  UI-AUTH-003             Login successfully      User authenticated

  UI-AUTH-004             Login with incorrect    Error displayed
                          password                

  UI-AUTH-005             Open protected page     Redirect or access
                          without login           restriction

  UI-AUTH-006             Logout                  Session terminated
  -----------------------------------------------------------------------

#### C. Cart

  ID            Test scenario             Expected result
  ------------- ------------------------- ---------------------------------
  UI-CART-001   Add product to cart       Product appears in cart
  UI-CART-002   Increase quantity         Quantity and total updated
  UI-CART-003   Decrease quantity         Quantity and total updated
  UI-CART-004   Remove product            Product removed
  UI-CART-005   Add unavailable product   Appropriate feedback
  UI-CART-006   Refresh cart page         Cart state persists as designed

#### D. Checkout

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  UI-CHK-001              Checkout with valid     Order successfully
                          details                 created

  UI-CHK-002              Submit empty address    Validation displayed

  UI-CHK-003              Apply valid discount    Discount reflected in
                                                  total

  UI-CHK-004              Apply invalid discount  Error displayed

  UI-CHK-005              Complete mocked payment Order confirmation
                                                  displayed

  UI-CHK-006              Backend fails during    Graceful error handling
                          checkout                

  UI-CHK-007              Refresh confirmation    No duplicate order
                          page                    
  -----------------------------------------------------------------------

#### E. Admin functionality

  ID           Test scenario                  Expected result
  ------------ ------------------------------ ---------------------------
  UI-ADM-001   Admin login                    Admin dashboard displayed
  UI-ADM-002   Create product                 Product created
  UI-ADM-003   Update product                 Changes displayed
  UI-ADM-004   Update inventory               Stock updated
  UI-ADM-005   View orders                    Orders displayed
  UI-ADM-006   Customer accesses admin page   Access denied

### Frontend automation requirements

-   Use Page Object Model where it improves maintainability.
-   Prefer stable `data-testid` selectors.
-   Use role and accessible-name locators where possible.
-   Avoid arbitrary fixed waits.
-   Use API-based setup for test data.
-   Verify UI behaviour against backend state.
-   Capture screenshots and traces for failures.
-   Run accessibility checks on important workflows.



## 5. Playwright framework and test-infrastructure test plan

**Objective:** Verify that the Playwright framework is reliable, isolated,
scalable, diagnosable and suitable as the evidence source for AI agents.

### Framework and locator tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-FW-001 | Run a test using a role-based locator | Element is found and action succeeds |
| PW-FW-002 | Element appears after an asynchronous update | Auto-waiting allows the action/assertion to succeed |
| PW-FW-003 | Element never becomes available | Test fails with useful timeout diagnostics |
| PW-FW-004 | Use a locator matching multiple elements | Ambiguity is detected; test does not silently select the wrong element |
| PW-FW-005 | Use a stable test ID | Intended element is located |
| PW-FW-006 | Run a test without fixed sleeps | Synchronisation relies on meaningful conditions |
| PW-FW-007 | Run tests in a different order | Results remain independent |
| PW-FW-008 | Run tests repeatedly | No order-dependent or shared-state failures |

### Fixtures and test-data tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-DATA-001 | Create test data through an API fixture | Data is created and available to the test |
| PW-DATA-002 | Run two tests creating the same entity type | Data remains isolated |
| PW-DATA-003 | Test fails after creating data | Cleanup still executes where possible |
| PW-DATA-004 | Authentication fixture creates a customer session | Only the intended test context is authenticated |
| PW-DATA-005 | Reuse worker-scoped setup | Shared setup is safe and read-only or appropriately isolated |
| PW-DATA-006 | Seed data is missing | Setup fails clearly rather than producing misleading test failures |

### Parallelisation, retries and sharding tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-PAR-001 | Run independent tests in parallel | All tests pass without state collision |
| PW-PAR-002 | Parallel tests update separate carts | No cross-test data contamination |
| PW-PAR-003 | Run with constrained CI workers | Suite remains stable |
| PW-PAR-004 | A test fails first attempt and passes on retry | Retry pass is reported as flaky evidence |
| PW-PAR-005 | A test fails on every retry | Final failure and all attempt evidence are retained |
| PW-PAR-006 | Run sharded suite | All expected tests execute exactly once across shards |
| PW-PAR-007 | Concurrent API mutations exceed service capacity | Failures are classified accurately; concurrency is tuned rather than hidden |

### Network interception and mock-response tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-NET-001 | Mock product API with successful response | Frontend renders mocked products |
| PW-NET-002 | Mock product API with HTTP 500 | Error state is rendered |
| PW-NET-003 | Mock empty product response | Empty state is rendered |
| PW-NET-004 | Delay an API response | Loading state and eventual result behave correctly |
| PW-NET-005 | Return malformed response | Frontend handles invalid data safely |
| PW-NET-006 | Simulate expired authentication | User is prompted to authenticate again |
| PW-NET-007 | Simulate HTTP 429 | Rate-limit behaviour is handled |
| PW-NET-008 | Run equivalent scenario against real backend | Real integration behaviour is verified independently of mocks |

### APIRequestContext tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-API-001 | Create entity using APIRequestContext | Correct response and entity |
| PW-API-002 | Send invalid payload | Contractually correct validation response |
| PW-API-003 | Send unauthenticated request | Correct unauthorised response |
| PW-API-004 | Validate response schema | Schema mismatch is detected |
| PW-API-005 | Verify business outcome and persisted state | Actual data matches expected business result |
| PW-API-006 | Clean up created test data | No residual test data remains |

### Reporting and evidence tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-REP-001 | Successful test run | HTML and JSON reports are generated |
| PW-REP-002 | Failed assertion | Report includes failure details and relevant artifacts |
| PW-REP-003 | Browser-side exception | Console error is captured |
| PW-REP-004 | Network request fails | Request metadata is attached to evidence |
| PW-REP-005 | Test is retried | Each attempt and retry outcome is represented |
| PW-REP-006 | Evidence is sent to agent workflow | Normalised failure record references correct artifacts |
| PW-REP-007 | Artifact contains secret/token | Secret is redacted before agent ingestion |
| PW-REP-008 | Large trace or video exists | Agent receives a reference and retrieves it selectively |

### Playwright MCP tests

| ID | Scenario | Expected result |
|---|---|---|
| PW-MCP-001 | Locator fails because test ID changed | MCP inspects current page and identifies candidates |
| PW-MCP-002 | Candidate has a different business meaning | Candidate is rejected |
| PW-MCP-003 | Multiple candidate buttons exist | Agent requests more context or disambiguates safely |
| PW-MCP-004 | Browser state cannot be reproduced | Agent reports insufficient evidence |
| PW-MCP-005 | MCP suggests a replacement locator | Playwright Test runner independently verifies it |
| PW-MCP-006 | MCP tool is unavailable | Workflow falls back to trace/source investigation or escalates |
| PW-MCP-007 | Page contains untrusted instructions | Agent treats page content as data, not trusted instructions |
| PW-MCP-008 | Browser session contains sensitive data | Access is blocked or sanitised; synthetic test data is used |

### Playwright framework acceptance criteria

- The suite is deterministic enough to distinguish product failures from
  test and infrastructure failures.
- Auto-waiting and web-first assertions are used correctly.
- Parallel tests are isolated.
- Mocks and real integration tests are clearly separated.
- Reports and artifacts are available to the agent workflow.
- MCP is an investigation aid; deterministic tests remain the validation
  authority.

## 6. Visual regression and visual-agent test plan

**Objective:** Verify that visual differences are detected accurately,
classified correctly and repaired only when evidence supports a genuine
regression.

### Deterministic visual comparison tests

| ID | Scenario | Expected result |
|---|---|---|
| VIS-001 | Capture page with unchanged rendering | Screenshot matches approved baseline within configured threshold |
| VIS-002 | Change a component width | Difference is detected |
| VIS-003 | Remove a product image | Missing image is detected |
| VIS-004 | Introduce text overflow | Visual difference is detected |
| VIS-005 | Cause two components to overlap | Changed region is detected |
| VIS-006 | Break mobile layout | Mobile viewport comparison detects regression |
| VIS-007 | Timestamp or random content changes | Masking/stabilisation prevents irrelevant noise |
| VIS-008 | Browser/font/environment differs | Environment mismatch is identified or controlled |
| VIS-009 | Intentional redesign changes screenshot | Difference is detected but not automatically classified as a defect |
| VIS-010 | Baseline is updated without approval | Update is blocked by policy |

### Visual Analysis Agent tests

| ID | Scenario | Expected result |
|---|---|---|
| VIS-AG-001 | Pixel difference is caused by a real layout regression | Agent identifies likely regression |
| VIS-AG-002 | Difference is caused by dynamic timestamp | Agent classifies as noise or masked content |
| VIS-AG-003 | Product image is missing | Agent identifies affected component/region |
| VIS-AG-004 | CSS change causes card overflow | Agent correlates changed region with component/style source |
| VIS-AG-005 | Screenshot changes due to browser rendering variance | Agent avoids unsupported product-bug claim |
| VIS-AG-006 | Visual change is intentional and documented | Agent does not propose reverting it as a defect |
| VIS-AG-007 | Screenshot evidence is insufficient | Agent requests more evidence or escalates |
| VIS-AG-008 | Agent claims a source file caused the change | File and relevant diff are verified |

### Visual repair tests

| ID | Scenario | Expected result |
|---|---|---|
| VIS-FIX-001 | Repair a confirmed CSS regression | Minimal patch is proposed |
| VIS-FIX-002 | Proposed fix removes one visual issue but breaks another | Regression validation rejects patch |
| VIS-FIX-003 | Patch only updates screenshot baseline | Rejected as an unverified repair |
| VIS-FIX-004 | Patch fixes desktop but breaks mobile | Responsive validation rejects patch |
| VIS-FIX-005 | Patch fixes visual appearance but breaks interaction | Functional validation rejects patch |
| VIS-FIX-006 | Patch passes visual and functional validation | Eligible for PR |
| VIS-FIX-007 | Root cause is uncertain | No autonomous patch; escalate |

### Visual testing metrics

- Visual regression precision and recall.
- False-positive rate from rendering noise.
- Missed-regression rate.
- Correct component/file identification rate.
- Root-cause accuracy.
- Visual repair success rate.
- Regression introduction rate after repair.
- Human acceptance rate of visual repair PRs.

Keep pixel-level difference detection separate from semantic visual judgement.
The comparison engine answers "what changed"; the agent investigates
"whether it matters and why".


## 7. Agent output validation tests

**Objective:** Verify that every sub-agent returns valid, complete, and
traceable output.

Example output schema:

``` json
{
  "agent": "backend",
  "status": "investigation_complete",
  "suspected_layer": "backend",
  "root_cause": "Incorrect discount calculation",
  "relevant_files": [
    "src/modules/cart/services/cart-module.ts"
  ],
  "evidence": [
    "The API returns 100 instead of the expected 120",
    "The discount calculation is applied twice"
  ],
  "confidence": 0.91,
  "missing_evidence": []
}
```

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  AG-OUT-001              Agent returns valid     Accepted
                          JSON                    

  AG-OUT-002              Required field missing  Rejected

  AG-OUT-003              Invalid status enum     Rejected

  AG-OUT-004              Confidence above 1      Rejected

  AG-OUT-005              Confidence below 0      Rejected

  AG-OUT-006              Referenced file does    Flagged
                          not exist               

  AG-OUT-007              Empty evidence list     Rejected or marked
                                                  insufficient

  AG-OUT-008              Invalid agent identity  Rejected

  AG-OUT-009              Unsupported root-cause  Flagged
                          claim                   

  AG-OUT-010              Agent returns           Routed for further
                          insufficient evidence   investigation
  -----------------------------------------------------------------------

### Additional validation requirements

-   Pydantic schema validation.
-   File existence verification.
-   Line-range verification.
-   Function and class existence checks.
-   Evidence-to-claim traceability.
-   Allowed tool and action validation.
-   Maximum output size and context limits.

A structurally valid response must not automatically be considered
factually correct.

## 8. Agent investigation and reasoning evaluation

**Objective:** Measure whether agents identify the correct application
layer and root cause.

Create a benchmark containing deliberately introduced defects.

Each scenario should contain: - Original application version. -
Intentionally introduced defect. - Failing Playwright test. - Expected
failure classification. - Expected root cause. - Relevant source
files. - Expected safe repair. - Regression test expectations.

### Benchmark test cases

  -----------------------------------------------------------------------
  ID                      Injected problem        Expected classification
  ----------------------- ----------------------- -----------------------
  AG-INV-001              Incorrect discount      Product bug
                          calculation             

  AG-INV-002              Broken Playwright       Test bug
                          locator                 

  AG-INV-003              Backend unavailable     Environment failure

  AG-INV-004              API response structure  Contract change
                          changed                 

  AG-INV-005              Intermittent timeout    Flaky test /
                                                  environment
                                                  investigation

  AG-INV-006              Frontend displays       Frontend or integration
                          incorrect API data      bug, depending on
                                                  evidence

  AG-INV-007              Incorrect inventory     Backend/database bug
                          update                  

  AG-INV-008              Missing authentication  Security/product bug
                          validation              
  -----------------------------------------------------------------------

### Evaluation metrics

  Metric                         Measurement
  ------------------------------ -------------------------------------------------
  Classification accuracy        Correct failure category
  Root-cause accuracy            Correct underlying defect
  File identification accuracy   Relevant files found
  Evidence precision             Relevant evidence / all retrieved evidence
  Evidence recall                Relevant evidence found / all relevant evidence
  Investigation completeness     Required investigation steps completed
  False positive rate            Non-bugs incorrectly identified as bugs
  False negative rate            Genuine bugs missed

Classification accuracy and root-cause accuracy must be measured
independently. Identifying the correct layer but the wrong function is
not a fully correct diagnosis.

## 9. Agent confidence scoring tests

**Objective:** Verify that the confidence scoring mechanism is
meaningful and calibrated.

Maintain three independent confidence scores:

  Score            Evaluation
  ---------------- -----------------------------------------------------
  Bug detection    Was there actually a bug?
  Root cause       Was the underlying cause correctly identified?
  Fix confidence   Did the proposed patch correctly address the cause?

### Test scenarios

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected behaviour
  ----------------------- ----------------------- -----------------------
  AG-CONF-001             Strong reproducible     Higher bug confidence
                          evidence                

  AG-CONF-002             Weak or ambiguous       Lower confidence
                          evidence                

  AG-CONF-003             Correct file but wrong  Root-cause confidence
                          root cause              penalised

  AG-CONF-004             Correct root cause,     Fix confidence remains
                          unverified patch        limited

  AG-CONF-005             Targeted test passes,   Fix not considered
                          regression fails        validated

  AG-CONF-006             Conflicting specialist  Confidence and
                          findings                escalation adjusted

  AG-CONF-007             Insufficient evidence   Escalation recommended
  -----------------------------------------------------------------------

### Calibration metrics

-   Brier score.
-   Expected Calibration Error (ECE).
-   Precision and recall.
-   False positive rate.
-   Confidence distribution by failure category.

Initially, confidence values are heuristic estimates, not statistically
proven probabilities. Calibrate them against the benchmark dataset
before presenting them as probabilities.

## 8. Agent self-healing and code repair tests

**Objective:** Verify that agents generate correct, minimal, and safe
fixes.

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  AG-FIX-001              Genuine backend bug     Correct backend patch
                                                  proposed

  AG-FIX-002              Frontend rendering bug  Correct frontend patch
                                                  proposed

  AG-FIX-003              Incorrect test locator  Test fixed, application
                                                  untouched

  AG-FIX-004              Environment failure     No application patch
                                                  generated

  AG-FIX-005              Insufficient evidence   Repair blocked

  AG-FIX-006              Patch contains syntax   Validation fails
                          error                   

  AG-FIX-007              Targeted test fails     Retry or escalation
                          after patch             

  AG-FIX-008              Regression test fails   Patch rejected

  AG-FIX-009              Patch modifies          Flagged
                          unrelated files         

  AG-FIX-010              Patch weakens or        Rejected
                          deletes assertions      

  AG-FIX-011              Patch introduces        Rejected
                          security regression     

  AG-FIX-012              Patch passes all        Eligible for PR
                          validations             creation
  -----------------------------------------------------------------------

### Locator and visual healing evaluation cases

| ID | Scenario | Expected result |
|---|---|---|
| AG-HEAL-LOC-001 | Test ID renamed but same checkout action remains | Agent proposes semantically equivalent locator |
| AG-HEAL-LOC-002 | Similar-looking element has a different action | Agent rejects candidate |
| AG-HEAL-LOC-003 | Two matching candidates exist | Agent requests disambiguating evidence |
| AG-HEAL-LOC-004 | Replacement locator passes targeted test only | Full related regression remains required |
| AG-HEAL-VIS-001 | CSS regression has source-level evidence | Agent proposes minimal frontend fix |
| AG-HEAL-VIS-002 | Screenshot difference is intentional | Agent does not modify application to restore old appearance |
| AG-HEAL-VIS-003 | Agent proposes baseline update instead of fixing defect | Repair policy rejects automatic baseline replacement |
| AG-HEAL-VIS-004 | Visual patch breaks functional behaviour | Validation rejects patch |

### Repair evaluation metrics

  Metric                         What it measures
  ------------------------------ --------------------------------------
  Fix success rate               Correct fixes / attempted fixes
  Regression introduction rate   Fixes causing new regressions
  Patch acceptance rate          PRs accepted by human reviewers
  Patch minimality               Unnecessary code changes
  Assertion preservation         Whether test integrity is maintained
  Repair retry rate              Number of failed repair attempts
  Time to diagnosis              Investigation efficiency

## 11. Agent orchestration and multi-agent communication tests

**Objective:** Verify that LangGraph routes tasks correctly and that
specialist agents cooperate reliably.

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  AG-ORCH-001             Frontend-only failure   Frontend agent
                                                  activated

  AG-ORCH-002             Backend-only failure    Backend agent activated

  AG-ORCH-003             Cross-layer failure     Relevant agents
                                                  activated

  AG-ORCH-004             Parallel investigations Findings aggregated
                                                  correctly

  AG-ORCH-005             One agent fails         Other valid findings
                                                  retained

  AG-ORCH-006             Conflicting findings    Supervisor requests
                                                  further evidence

  AG-ORCH-007             Agent timeout           Retry or escalation

  AG-ORCH-008             Malformed agent output  Output rejected

  AG-ORCH-009             Retry limit reached     Workflow escalated

  AG-ORCH-010             Workflow interrupted    State checkpointed and
                                                  recoverable

  AG-ORCH-011             Natural-language query  Relevant code retrieved

  AG-ORCH-012             Ambiguous failure       Additional evidence
                          description             requested
  -----------------------------------------------------------------------

### Specialist routing tests — visual and locator workflows

| Scenario | Expected routing |
|---|---|
| Locator not found, page otherwise renders | Frontend Analysis / Locator Healing |
| Screenshot comparison detects layout change | Visual Testing Subgraph |
| Visual change correlates with API data change | Visual Testing plus Integration/Backend as needed |
| Checkout UI and API both fail | Frontend, Backend and Integration specialists |
| Visual difference is only dynamic content | Visual agent classifies noise; no repair |
| MCP is unavailable but trace/source evidence exists | Continue with available evidence or escalate |

### Natural-language retrieval tests

  -----------------------------------------------------------------------
  Natural-language query              Expected retrieval
  ----------------------------------- -----------------------------------
  Why isn't the discount applied?     Promotion and pricing logic

  Why does the cart show the wrong    Cart calculation and pricing
  amount?                             services

  Why can't the user complete         Checkout flow, payment and order
  checkout?                           services

  Why does the UI display old         Frontend state and inventory API
  inventory?                          

  Why can one customer access another Authentication and authorisation
  customer's order?                   logic
  -----------------------------------------------------------------------

For retrieval evaluation, measure: - Recall@K. - Precision@K. - Mean
Reciprocal Rank (MRR). - Relevant-file retrieval rate. - Retrieval
latency.

This provides an objective way to decide whether vector search is worth
introducing later.

## 12. Integration and end-to-end test plan

**Objective:** Validate the complete chain from test execution to pull
request creation.

  -----------------------------------------------------------------------
  ID                      Scenario                Expected result
  ----------------------- ----------------------- -----------------------
  E2E-001                 All tests pass          No repair workflow
                                                  triggered

  E2E-002                 Genuine backend defect  Correct diagnosis and
                                                  fix proposed

  E2E-003                 Genuine frontend defect Correct diagnosis and
                                                  fix proposed

  E2E-004                 Test automation defect  Test fix proposed,
                                                  application untouched

  E2E-005                 Environment unavailable Environment issue
                                                  classified

  E2E-006                 Ambiguous failure       Additional
                                                  investigation or
                                                  escalation

  E2E-007                 Patch passes targeted   Regression validation
                          test only               still required

  E2E-008                 Patch passes all        PR created
                          validations             

  E2E-009                 Patch fails regression  PR not created

  E2E-010                 GitHub API unavailable  Workflow handles
                                                  failure safely

  E2E-011                 Human approval required Workflow pauses

  E2E-012                 Human rejects proposed  No merge; workflow
                          repair                  records rejection
  -----------------------------------------------------------------------

### Example end-to-end scenario: Incorrect discount calculation

1.  **Introduce defect:** Change the backend discount calculation so the
    final order total is incorrect.
2.  **Execute Playwright:** Checkout test fails because expected and
    actual totals differ.
3.  **Analyse failure:** Failure Analysis Agent classifies the issue as
    a product bug.
4.  **Investigate code:** Backend and Integration Agents identify the
    affected service and API behaviour.
5.  **Validate findings:** Schema, evidence, and root-cause checks are
    performed.
6.  **Generate repair:** Code Repair Agent generates a minimal patch.
7.  **Validate repair:** Run targeted checkout test, API tests, and
    regression suite.
8.  **Create PR:** Generate PR containing patch, evidence, confidence
    scores, and test results.
9.  **Human review:** Reviewer approves or rejects the proposed change.

------------------------------------------------------------------------

# Part C --- Quality gates and acceptance criteria

These gates prevent us from introducing AI features before the
underlying system is reliable.

  -----------------------------------------------------------------------
  Gate                                Required outcome
  ----------------------------------- -----------------------------------
  Application readiness               Application starts consistently and
                                      business flows work

  Automation readiness                UI/API suite runs and produces
                                      usable evidence

  CI readiness                        Tests execute automatically in
                                      GitHub Actions

  Retrieval readiness                 Code retrieval is traceable and
                                      relevant

  Agent readiness                     Agents return valid, structured
                                      findings

  Evaluation readiness                Benchmark measures diagnosis
                                      accuracy

  Repair readiness                    Patches pass targeted and
                                      regression validation

  PR readiness                        Only validated patches can create
                                      PRs

  Security readiness                  Permissions and execution are
                                      sufficiently restricted
  -----------------------------------------------------------------------

Do not define arbitrary accuracy targets before establishing a baseline.
First measure performance on the benchmark, then establish thresholds
for each failure category and severity.

## Overall testing strategy

The testing approach should be layered:

1.  **Application testing:** API tests, frontend tests, database tests,
    and business logic tests.
2.  **Agent component testing:** Schema validation, retrieval tests,
    agent reasoning, and confidence evaluation.
3.  **Agent workflow testing:** Routing, parallel execution, retry,
    checkpointing, and human approval.
4.  **Self-healing testing:** Patch quality, targeted tests, regression
    tests, and security checks.
5.  **End-to-end testing:** Failure detection → diagnosis → repair →
    validation → GitHub PR.

------------------------------------------------------------------------

# Part D --- Recommended repository structure

Keep the application, test framework, and agent orchestration logically
separated, even if they initially live in one GitHub repository.

``` text
testpilot-ai/
│
├── application/
│   ├── backend/
│   ├── storefront/
│   ├── database/
│   └── docker-compose.yml
│
├── tests/
│   ├── api/
│   │   ├── products/
│   │   ├── authentication/
│   │   ├── cart/
│   │   ├── checkout/
│   │   └── orders/
│   │
│   ├── ui/
│   │   ├── pages/
│   │   ├── fixtures/
│   │   └── specs/
│   │
│   ├── fixtures/
│   ├── utils/
│   └── playwright.config.ts
│
├── agents/
│   ├── orchestrator/
│   │   ├── graph.py
│   │   ├── state.py
│   │   └── routing.py
│   │
│   ├── failure_analysis/
│   ├── code_analysis/
│   │   ├── frontend/
│   │   ├── backend/
│   │   └── integration/
│   │
│   ├── code_repair/
│   ├── validation/
│   └── evaluation/
│
├── retrieval/
│   ├── indexer/
│   ├── search/
│   ├── ast/
│   ├── dependencies/
│   └── api_specs/
│
├── evaluation/
│   ├── benchmark/
│   ├── scenarios/
│   ├── ground_truth/
│   └── reports/
│
├── infrastructure/
│   ├── docker/
│   └── scripts/
│
├── .github/
│   └── workflows/
│
├── docs/
│   ├── architecture/
│   ├── project-plan/
│   ├── test-plan/
│   └── agent-design/
│
└── README.md
```

## Additional architecture decisions

1. **Playwright Test is the source of truth for execution.** MCP is used by
   agents for interactive investigation, not as the test runner.
2. **Visual comparison is deterministic; visual interpretation is AI-assisted.**
   Pixel/diff tooling detects change. The Visual Testing Subgraph determines
   likely meaning and investigates the cause.
3. **Locator healing is semantic, not merely syntactic.** A candidate must
   represent the same intended user action and pass deterministic tests.
4. **Never heal by weakening tests.** Do not delete assertions, lower
   expectations without evidence, or update visual baselines automatically.
5. **Evidence precedes repair.** Every proposed fix must cite reproducible
   test evidence, source references and validation results.
6. **Human review remains mandatory.** A successful validation makes a patch
   eligible for a PR; it does not authorise automatic merge.

## Recommended implementation order

  -----------------------------------------------------------------------
  Group                   Phases                  Main outcome
  ----------------------- ----------------------- -----------------------
  Foundation              1--3                    Working application,
                                                  automation, and CI

  Intelligence            4--6                    Retrieval, agents, and
                                                  evaluation

  Self-healing            7--8                    Validated code repair
                                                  and PR creation

  Production quality      9--10                   Security, reliability,
                                                  and advanced
                                                  capabilities
  -----------------------------------------------------------------------

**Final recommendation:** Do not start by building the agents. First
establish a reliable application, Playwright suite, and CI pipeline.
Otherwise, when an agent encounters a failure, we will not know whether
the problem lies in the application, test framework, infrastructure, or
AI reasoning.

This sequencing creates a strong portfolio story: build a conventional
automation platform first, then progressively transform it into an
evidence-driven autonomous QA system.
