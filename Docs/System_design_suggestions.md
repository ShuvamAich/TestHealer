from pathlib import Path

src = Path("/mnt/data/TestPilot_AI_Project_and_Test_Plan_Revised.md")
out = Path("/mnt/data/TestPilot_AI_Complete_Architecture_Project_and_Test_Plan.md")
content = src.read_text(encoding="utf-8")

insert = r"""
## System architecture and design decisions

This section consolidates the system-level architecture decisions that guide
the implementation plan below.

### 1. High-level architecture

TestPilot AI is a graph-orchestrated QA investigation and repair platform.
It combines deterministic test execution and repository tools with bounded
AI reasoning.

```mermaid
flowchart TD
    A[GitHub event or manual trigger] --> B[GitHub Actions workflow]
    B --> C[Start application and dependencies]
    C --> D[Playwright Test execution]
    D --> E[Evidence collector and normaliser]
    E --> F[LangGraph supervisor]
    F --> G[Failure classification]
    G --> H{Failure type and evidence}
    H -->|Frontend or locator| I[Frontend Analysis subgraph]
    H -->|Backend or data| J[Backend Analysis subgraph]
    H -->|Cross-layer| K[Integration Analysis subgraph]
    H -->|Visual mismatch| L[Visual Testing subgraph]
    I --> M[Finding aggregation]
    J --> M
    K --> M
    L --> M
    M --> N[Evidence and confidence evaluation]
    N --> O{Repair justified?}
    O -->|No or uncertain| P[Escalate with findings]
    O -->|Yes| Q[Repair plan and policy gate]
    Q --> R[Isolated patch branch/worktree]
    R --> S[Lint, targeted tests, regression tests]
    S --> T{Validation passed?}
    T -->|No| P
    T -->|Yes| U[Create pull request]
    U --> V[Human review and merge]
```

The architecture has two primary planes:

| Plane | Responsibilities | Main components |
|---|---|---|
| Control plane | Workflow state, reasoning, routing, retries, confidence, policy decisions and escalation | Python, LangGraph, Pydantic |
| Execution plane | Application startup, test execution, code search, browser inspection, patching, validation and GitHub operations | GitHub Actions, Playwright, Docker, repository tools, GitHub API |

The LLM decides what evidence to investigate and proposes explanations or
changes. Deterministic tools perform operations that should be repeatable:
running tests, searching files, checking references, applying diffs, linting,
validating patches and creating pull requests.

**MVP deployment decision:** Run Playwright and the LangGraph workflow on the
same ephemeral GitHub Actions runner after the application environment is
started. Keep the Python orchestration code modular so it can later move to a
persistent service if workflows become long-running or require durable
execution across runner lifetimes. Do not start with a microservice per agent.

### 2. Workflow lifecycle

1. GitHub Actions checks out the target commit and starts the test environment.
2. PostgreSQL, Redis (if required), the Medusa backend and storefront are
   started and health-checked.
3. Database migrations and deterministic seed data are applied.
4. Playwright executes the selected UI, API and visual test suites.
5. The evidence collector parses machine-readable reports and attaches
   references to traces, screenshots, videos, logs and network evidence.
6. The LangGraph supervisor classifies each failure.
7. Only relevant specialist subgraphs are invoked. Independent investigations
   may run in parallel; simple single-layer failures should use a smaller,
   sequential path.
8. Findings are validated against repository evidence and execution evidence.
9. Confidence assessments and policy checks determine whether a repair may be
   attempted.
10. A repair is applied in an isolated branch or worktree.
11. Static checks, the previously failing test, related tests and regression
    tests are run.
12. If validation passes, the system creates a pull request with evidence.
    A human reviews and merges it. The system never auto-merges.

### 3. Failure taxonomy and routing

The system must distinguish a real product defect from a failure in the test
or execution environment.

| Classification | Meaning | Default action |
|---|---|---|
| `PRODUCT_BUG` | Application behaviour violates an expected requirement | Investigate and consider application repair |
| `TEST_BUG` | Test, fixture, assertion or locator is incorrect while product behaviour is valid | Consider a test repair |
| `ENVIRONMENT_FAILURE` | Service startup, dependency, infrastructure or environment issue | Diagnose environment; do not patch product code |
| `CONTRACT_CHANGE` | API contract changed or consumer expectations are stale | Verify source-of-truth contract and intended change |
| `FLAKY_TEST` | Non-deterministic failure, including retry-only passes | Investigate instability; do not label as a clean pass |
| `UNKNOWN` | Evidence is insufficient or contradictory | Gather evidence or escalate |

Examples of routing:

- A missing button locator normally routes to Frontend Analysis and its
  Locator Healing capability.
- An incorrect calculated discount may route to Backend Analysis and
  Integration Analysis.
- A UI displaying a response field incorrectly may require Frontend,
  Backend and Integration investigations.
- A screenshot mismatch routes to Visual Testing.
- A database migration or persistence issue initially routes to Backend
  Analysis, which owns database investigation in the MVP.

Do not invoke every specialist for every failure. Use parallel
fan-out/fan-in only when there are independent hypotheses across layers.
LangGraph subgraphs provide specialist boundaries; `Send` can be used for
dynamic parallel investigation and reducers can aggregate findings.

### 4. Agent boundaries and responsibilities

| Component | Responsibilities | Notes |
|---|---|---|
| Supervisor | Owns workflow state, routing, retries, aggregation and escalation | Does not perform all specialist analysis itself |
| Failure Analysis | Classifies the failure and identifies missing evidence | Can be a graph node or small subgraph |
| Frontend Analysis | React/Next.js components, pages, hooks, state, styling, browser behaviour | Includes Locator Healing initially |
| Backend Analysis | Medusa routes, services, modules, business logic and database interactions | Database analysis remains a capability initially |
| Integration Analysis | API contracts, request/response mapping and frontend/backend data flow | Invoked for cross-layer failures |
| Visual Testing | Screenshot comparison, visual interpretation and component correlation | Separate subgraph because its evidence and evaluation are distinct |
| Code Repair | Produces a bounded, minimal patch from validated findings | Not allowed to change unrelated behaviour |
| Validation | Runs deterministic checks and records results | Validation is not an LLM opinion |
| GitHub/PR adapter | Creates branch/commit/PR after policy gates | Least-privilege write access |

Avoid creating a separate agent for every capability. Locator healing belongs
inside Frontend Analysis at first. Database analysis belongs inside Backend
Analysis. Split these into separate subgraphs only when their complexity,
evaluation needs or independent lifecycle justify it.

### 5. Agent state, context and evidence management

Keep LangGraph state small. Store large evidence artifacts outside the graph
state and pass references to them.

A practical state model should include:

| State group | Example fields |
|---|---|
| Run metadata | `run_id`, repository, branch, commit SHA, workflow URL |
| Environment | app version, browser, OS, viewport, service health |
| Test execution | failed test IDs, retry history, project, duration, exit status |
| Evidence | report references, trace paths, screenshot paths, log references, network evidence references |
| Classification | failure type, rationale, missing evidence |
| Investigation | specialist findings, hypotheses, retrieved file references, contradictions |
| Confidence | bug detection, root cause and fix assessments |
| Repair | repair category, allowed files, patch reference, attempt number |
| Validation | lint result, targeted test result, regression result, visual/accessibility result |
| PR | branch, commit, PR URL, review status |

Every finding must be tied to the exact commit SHA being investigated.
File references should include paths and line ranges where possible.
Large traces, screenshots and payloads should not be copied wholesale into
LLM context. Retrieve only the relevant portions when an agent requests them.

Use LangGraph checkpointing for recoverable workflow state. For the MVP,
GitHub Actions artifacts can retain reports and large evidence files.
If the workflow later needs to survive runner termination, use a persistent
checkpointer and external artifact storage.

### 6. Specialist context and communication

- Give each specialist an isolated, task-specific context rather than the
  entire conversation or repository.
- Start with a small set of relevant files and expand retrieval only when
  evidence requires it.
- Initial operational limits can be configured as 5–10 files per specialist,
  a soft maximum of 20 relevant files, no more than 3 parallel specialists,
  and 2 investigation retries. These are starting guardrails, not universal
  constants; tune them using evaluation results.
- Use natural language for explanations and hypotheses.
- Use Pydantic-validated structured objects for graph handoffs, findings,
  evidence references, confidence and decisions.
- Detect contradictory findings and request more evidence or escalate rather
  than silently choosing one conclusion.

Natural-language descriptions can initiate code search, but natural language
alone is not a retrieval mechanism. Convert a failure description into
structured search intent, then use repository search, AST information,
dependency relationships and API specifications to retrieve actual code.

### 7. Codebase retrieval and indexing

Build a commit-aware index of the repository. Initially use deterministic
retrieval rather than introducing a vector database by default.

| Retrieval source | Information |
|---|---|
| Frontend index | Components, pages, hooks, state and API clients |
| Backend index | Routes, controllers, services and modules |
| Database index | Models, migrations and relationships |
| Test index | Playwright tests, fixtures and helpers |
| API index | Endpoints, methods and OpenAPI schemas |
| Dependency index | Imports, references and module relationships |
| Change index | Git diff and files changed in the target commit |

Initial tools: `ripgrep`, AST parsing, import/dependency mapping, OpenAPI
lookup and Git diff inspection.

Index by commit SHA and cache the result. Rebuild or incrementally update
after source changes. Never mix source references from different commits.

**Vector database decision:** Do not add one in the MVP. Add semantic or
hybrid retrieval only if a benchmark shows keyword/AST retrieval is
insufficient. Evaluate retrieval using Recall@K, Precision@K, MRR and the
rate at which the correct file/function appears in the retrieved set.
A future hybrid retriever can combine exact symbol search, keyword search,
AST/dependency traversal and semantic retrieval.

### 8. Confidence, validation and approval are different gates

Maintain three distinct confidence assessments:

1. **Bug detection confidence:** Is there sufficient evidence that a genuine
   defect exists?
2. **Root cause confidence:** Is the identified cause supported by the
   evidence?
3. **Fix confidence:** Is the proposed patch likely to address that cause
   without unintended effects?

Do not ask a model to invent a percentage and treat it as a calibrated
probability. Begin with explicit evidence dimensions and heuristic scores;
calibrate them against labelled benchmark cases.

Possible initial evidence dimensions include reproducibility,
expected-versus-actual behaviour, independent execution evidence, source-code
evidence and cross-layer consistency. For fix assessment, consider whether
the patch addresses the supported cause, whether the diff is minimal, and
whether targeted and regression validation pass. Avoid double-counting the
same evidence.

Illustrative thresholds may be used to route work (for example, high scores
to deterministic validation, medium scores to further evidence collection,
and low scores to human escalation), but thresholds must be tuned from
measured results. No score can bypass deterministic validation or human
review.

Example schema:

```python
from pydantic import BaseModel, Field

class ConfidenceAssessment(BaseModel):
    bug_detection_score: float = Field(ge=0, le=100)
    root_cause_score: float = Field(ge=0, le=100)
    fix_score: float | None = Field(default=None, ge=0, le=100)
    evidence: list[str]
    missing_evidence: list[str]
    reasoning: str
    recommendation: str
```

Validation status and approval status must be stored separately from
confidence. A high-confidence patch that fails tests is rejected. A
high-confidence patch that passes tests still requires human review before
merge.

### 9. Evaluation strategy

Evaluate both each specialist subgraph and the complete workflow.

**Structural and evidence validation**
- Validate every output against Pydantic schemas.
- Verify that cited files, functions, routes and line references exist at the
  investigated commit.
- Verify that evidence references point to collected artifacts.
- Reject unsupported or incomplete handoffs before repair.

**Semantic evaluation**
- Classification correctness.
- Evidence relevance and sufficiency.
- Root-cause accuracy.
- Whether conclusions are supported by source and execution evidence.
- Contradictions, unsupported assumptions and hallucinated references.
- Whether a repair changes the intended behaviour without weakening tests.

**Benchmark dataset**
Create repeatable seeded defects with ground-truth labels, such as:
- Incorrect cart or discount calculation.
- Changed accessible name or locator.
- Backend unavailable or dependency failure.
- API contract change.
- Flaky timeout or race condition.
- Frontend/backend response mismatch.
- Inventory or persistence defect.
- Missing authorisation check.
- Visual layout regression.
- Intentional redesign that should not be auto-classified as a bug.

**Core metrics**
- Failure classification accuracy, precision, recall and false-positive rate.
- Root-cause accuracy.
- Evidence precision/recall and retrieval Recall@K.
- Confidence calibration (for example, Brier score or expected calibration
  error when enough labelled data exists).
- Fix success rate.
- Regression introduction rate.
- Human PR acceptance rate.
- False auto-repair rate.
- Investigation duration and model/tool cost per run.

Use deterministic checks as the primary validation mechanism. LLM-as-judge
can supplement evaluation but should not be the sole acceptance gate.
Version prompts, model identifiers, graph configuration and benchmark
results so regressions can be detected.

### 10. Repair safety and GitHub security model

The repair workflow must be constrained by policy, not just by agent
instructions.

- Investigation agents receive read-only repository access.
- The repair agent returns a structured repair plan and proposed diff.
- A policy gate checks repair category, allowed files, scope and evidence.
- Apply patches only in an isolated branch or worktree.
- Restrict shell commands and file modifications using allowlists.
- Bound patch size, changed-file count, repair attempts and execution time.
- Run lint, targeted tests, related tests and regression tests before PR
  creation.
- Never write directly to the protected main branch.
- Never auto-merge.
- Do not delete tests, weaken assertions, disable security controls, bypass
  authentication/authorisation or rewrite visual baselines to force a pass.
- Security-sensitive changes require explicit human review.

For GitHub Actions, use least-privilege permissions. Keep ordinary test and
investigation jobs read-only. Separate the trusted PR-creation step and grant
only the permissions it needs. Do not expose write tokens or LLM credentials
to code from untrusted pull requests. Do not use `pull_request_target` to
execute untrusted PR code. Treat repository files, issue text, test output
and retrieved content as untrusted data; protect against prompt injection.

### 11. Visual testing architecture

Visual testing uses a deterministic comparison stage followed by AI
interpretation:

1. Capture the current screenshot under controlled rendering conditions.
2. Load the approved baseline.
3. Generate actual, expected and diff images using deterministic comparison.
4. Identify changed regions and quantify pixel differences.
5. Use a vision-capable model to interpret whether the difference is likely
   a regression, intentional change, rendering noise or uncertain.
6. Correlate the region with DOM/accessibility information, frontend source,
   CSS/assets and Git diff.
7. Return evidence, affected component hypotheses and confidence assessments.
8. If repair is justified, generate a minimal patch.
9. Re-run visual comparison against the original approved baseline, plus
   functional, responsive and accessibility checks.

Keep these judgements separate: difference detection, regression judgement,
root-cause assessment and fix assessment. A pixel difference is not
automatically a product defect. An intentional redesign requires an approved
baseline change by a human.

### 12. Observability and auditability

Record enough information to reproduce and audit each run:

- Repository, branch and commit SHA.
- Application/environment versions and browser configuration.
- Test IDs, execution results, retries and timing.
- Evidence collected and evidence retrieved by each agent.
- Model/provider and prompt versions.
- Graph transitions, tool calls and tool results.
- Agent inputs/outputs and validation results.
- Classification, confidence and missing evidence.
- Patch diff, changed files and policy decisions.
- Lint/test/visual/accessibility validation outcomes.
- PR creation and human review outcome.
- Token usage or model cost where available.

Useful operational dashboards should track classification quality,
investigation duration, retrieval quality, repair success, regression
introduction, false repairs, human acceptance and cost per run.

### 13. Key architecture decisions for the MVP

| Decision | MVP choice | Reason |
|---|---|---|
| Orchestration | LangGraph in Python | Explicit graph state, conditional routing, subgraphs and checkpointing |
| Deployment | GitHub Actions ephemeral runner | Lowest operational complexity; no always-on server required initially |
| Agent pattern | One supervisor with specialist subgraphs | Clear ownership without excessive agent proliferation |
| Models | One capable model initially, behind a provider interface | Easier evaluation and lower integration complexity |
| Agent context | Small, isolated specialist contexts | Reduces context overflow and irrelevant retrieval |
| Code retrieval | ripgrep, AST, OpenAPI and dependency index | Deterministic and inspectable before semantic search |
| Vector database | Not in MVP | Add only if retrieval evaluation demonstrates a need |
| Browser investigation | Playwright MCP selectively | Useful for live DOM/accessibility inspection, not test execution |
| Visual comparison | Deterministic diff plus vision-model interpretation | Separates measurable change from semantic judgement |
| Repair | Generate and validate patch in isolation | Prevents uncontrolled repository modification |
| Approval | Human review before merge | Confidence and passing tests do not replace review |

### 14. Recommended implementation order

1. Establish the Medusa application, database, Redis where required and
   Docker Compose environment.
2. Build the deterministic Playwright UI/API framework and test data setup.
3. Add CI execution, reports and a normalised evidence collector.
4. Implement a single LangGraph supervisor and failure classifier.
5. Add commit-aware code retrieval and one investigation path.
6. Add Frontend, Backend and Integration specialist subgraphs.
7. Add Locator Healing using Playwright MCP.
8. Add the Visual Testing subgraph and approved baseline process.
9. Add structured confidence assessments and benchmark evaluations.
10. Add isolated patch generation and deterministic validation.
11. Add secure GitHub PR creation and human review.
12. Harden security, observability, recovery and performance.

Do not implement every advanced feature before proving the core loop:
**test failure → evidence → correct classification → supported root cause →
minimal patch → deterministic validation → reviewable PR.**

"""

marker = "## Part A --- Implementation plan"
if marker not in content:
    raise RuntimeError("Could not find insertion point in source document.")
content = content.replace(marker, insert + "\n" + marker, 1)

# Add a concise project-level note clarifying that the test plan is version-aware.
content = content.replace(
    "The exact endpoint paths and payloads must be taken from the selected\nMedusa version's OpenAPI specification and custom routes.",
    "The exact endpoint paths and payloads must be taken from the selected\nMedusa version's OpenAPI specification and custom routes. Treat the cases below\nas behavioural scenarios; confirm endpoint names, payloads and status codes\nagainst the exact Medusa version and configuration used by the project."
)

out.write_text(content, encoding="utf-8")
print(f"Created: {out}")
print(f"Size: {out.stat().st_size:,} bytes")
print(f"Sections: {content.count('## ')}")
