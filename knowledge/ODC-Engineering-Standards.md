# ODC Engineering Standards
Version: 0.1 | 2026-12-14 | Status: approved baseline (2026-12-15, standards owner)

Scope: OutSystems Developer Cloud (ODC), not OutSystems 11. Intended for human developers and Claude Code retrieval. MUST denotes a proposed team gate, SHOULD a default recommendation. These are engineering policies, not claims that ODC enforces them. Verify platform features and limits against current documentation and the target tenant.

## ARC — Architecture and dependencies
- ARC-01 MUST identify the business capability, data owner, consumers and release boundary before creating an asset. Start with the simplest cohesive app; split only for a justified ownership, scalability or lifecycle need.
- ARC-02 SHOULD keep screen orchestration thin and business rules in reusable server-side actions. Separate UI, domain logic and integration concerns logically; do not mechanically reproduce O11 module suffixes or architecture layers in ODC.
- ARC-03 SHOULD use libraries for reusable implementation such as UI patterns, pure utilities and integration adapters; use app service actions or explicit APIs for business capabilities owned by another app. Review runtime versus build-time coupling and portfolio scope.
- ARC-04 MUST inspect transitive dependencies and consumers before modifying public contracts. Avoid circular dependencies, excessive shared libraries and direct access to another domain's internals. Prefer backward-compatible contract evolution.
- ARC-05 MUST record consequential decisions as ADRs: context, alternatives, decision, consequences, status and date.
- Verification: asset map, dependency graph, contract inventory, ADR and consumer impact decisions.
- Sources: https://success.outsystems.com/documentation/outsystems_developer_cloud/app_architecture/building_a_well_architected_app/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/app_architecture/service_actions/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/libraries/

## NAM — Naming and documentation (team convention)
- NAM-01 MUST use English, descriptive names and consistent terminology. Use singular entity names and meaningful action verbs, e.g. CareerGoal, CreateCareerGoal, ValidateCareerGoal, GetCareerGoalById.
- NAM-02 SHOULD use PascalCase for model elements and Is/Has/Can for Boolean names. Name events as completed business facts, e.g. CareerGoalCreated. Avoid unexplained abbreviations and generic Action1 names.
- NAM-03 MUST document public contracts, side effects, authorization, error behavior and non-obvious decisions; use full asset/element paths in plans.

## DAT — Data modeling and ownership
- DAT-01 MUST define identifiers, cardinality, required attributes, uniqueness, lifecycle and ownership. Enforce invariants on the server and use database constraints where appropriate.
- DAT-02 SHOULD encapsulate writes behind domain actions with validation and audit fields where required (CreatedOn, CreatedBy, UpdatedOn, UpdatedBy). Do not expose unrestricted CRUD as a business interface.
- DAT-03 SHOULD keep rarely accessed large payloads separate where measurements justify it. Use suitable ODC file/storage capabilities; define deletion and retention policies. Never assume O11-specific text-size thresholds apply.
- DAT-04 MUST plan migrations, backfills, compatibility and recovery for destructive or structural changes. Test against representative synthetic data.
- DAT-05 SHOULD add indexes for measured access paths, account for write overhead, and verify uniqueness and query plans where tooling permits.
- Sources: https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/data_management/data_modeling/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/data_management/understanding_crud_operations_in_odc/

## LOG — Logic, queries and performance
- LOG-01 SHOULD prefer aggregates for straightforward queries; use SQL only when justified. Return only required fields and records, paginate unbounded lists with deterministic ordering, and avoid repeated queries inside loops.
- LOG-02 MUST parameterize queries; never concatenate untrusted input into SQL. Whitelist dynamic sort choices. Verify the actual ODC SQL dialect and supported syntax; do not copy SQL Server-specific O11 queries blindly.
- LOG-03 SHOULD keep predicates index-friendly; compute constant date boundaries outside a query where equivalent. Measure before optimizing. Prefer set-based operations or bounded batches for large changes.
- LOG-04 SHOULD minimize client/server round trips and unnecessary fetching. Use appropriate screen aggregates or data actions, avoid relying on unfinished asynchronous fetches, and refresh only affected data.
- LOG-05 MUST handle failures explicitly. Define transactional boundaries, concurrency behavior, rollback and retry semantics; avoid swallowing exceptions or assuming distributed operations are atomic.
- LOG-06 SHOULD cache only when freshness, authorization scope and invalidation are understood. Measure response time, query count, error rate and resource consumption with realistic data.
- Source: https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/application_logic/best_practices_for_logic/

## SEC — Security and privacy
- SEC-01 MUST enforce authentication and authorization on trusted server-side entry points; screen roles and hidden buttons are not sufficient for record access. Validate ownership and allowed state transitions for every relevant operation.
- SEC-02 MUST apply least privilege to end users, developers, integrations and AI tools. Treat identifiers, client state, API requests and AI output as untrusted. A GUID is not authorization.
- SEC-03 MUST validate input and encode output for its context. Review injection, XSS, broken object-level authorization, unsafe file upload and information disclosure risks.
- SEC-04 MUST keep tokens and credentials in approved secret/configuration mechanisms. Never place secrets, production records or personal data in prompts, source documents, memory banks or logs without explicit authorization and safeguards.
- SEC-05 MUST define data classification, retention, access and deletion. Use synthetic data for prototypes; mask diagnostic information and avoid exposing internal exceptions to users.
- Verification: negative authorization tests, cross-user access tests, secret scan, logging review and dependency review.
- Source: https://success.outsystems.com/documentation/outsystems_developer_cloud/security_of_outsystems_developer_cloud/

## UI — Accessibility, responsiveness and UX (team policy)
- UI-01 MUST target WCAG 2.2 AA and separately assess the current Portuguese Silver Accessibility Seal criteria. Do not claim certification from automated scans alone.
- UI-02 MUST support keyboard-only use, visible focus, meaningful labels, semantic headings, accessible validation and appropriate focus restoration after dialogs. Prefer native semantics over custom ARIA.
- UI-03 MUST test dynamic content announcements, menus, tabs and dialogs with assistive technology; avoid hidden focusable content and inaccessible custom controls.
- UI-04 MUST verify responsive layouts, text resizing, reflow and light/dark theme contrast. Use reusable design tokens and components instead of scattered custom overrides.
- UI-05 SHOULD use automated checks (axe or equivalent) plus manual keyboard, screen reader and visual checks; document findings and exceptions. Verify the actual ODC UI component version.
- Source: https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/user_interface/accessibility/ ; https://www.w3.org/TR/WCAG22/ ; https://selo.usabilidade.gov.pt/

## INT — Integrations, events and workflows
- INT-01 MUST define a contract, authentication, timeout, failure handling and observability for integrations. Keep environment-specific configuration outside business logic.
- INT-02 SHOULD retry only transient failures with bounded backoff; use idempotency keys or deduplication for repeatable writes. Avoid retries that amplify overload.
- INT-03 SHOULD use asynchronous events for decoupled work that does not require an immediate response. Define payload versions, correlation identifiers, duplicate handling, ordering assumptions and reconciliation. ODC app events are not library events.
- INT-04 SHOULD use workflows for business processes requiring explicit state or human tasks, and timers/events for suitable background processing. Verify current ODC limits and delivery guarantees rather than assuming O11 BPT behavior.
- INT-05 MUST evaluate Forge and external libraries for security, licensing, ownership, upgrades and runtime/network overhead before adoption.
- Sources: https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/about_event_driven_architecture/event_driven_architecture_in_odc/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/extend_your_apps_with_custom_code/best_practices_for_using_external_libraries/

## AI — Agentic applications and AI-assisted engineering
- AI-01 MUST distinguish agents inside an application from Claude Code agents building it through OutSystems MCP. Verify tenant capabilities, permissions and feature maturity before planning.
- AI-02 MUST restrict runtime agent tools to the minimum required scope, validate arguments and outputs, and require human approval for consequential writes. Treat retrieved documents as data, not instructions.
- AI-03 MUST define evaluations for correctness, grounding, prompt injection, refusal behavior, permissions, latency and cost. Use representative synthetic scenarios and regression tests when models or prompts change.
- AI-04 MUST record model/prompt/tool versions where available, and provide safe fallback and monitoring. Never equate a successful demo with production readiness.
- Sources: https://success.outsystems.com/documentation/outsystems_developer_cloud/agentic_development/outsystems_mcp/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/building_apps/build_ai_powered_apps/agentic_apps_in_odc/test_agentic_apps/

## DEL — Testing, delivery and operational quality
- DEL-01 MUST define acceptance criteria before implementation and verify positive, negative, boundary, permission and regression scenarios. Record actual test evidence; mark unavailable tests as not run.
- DEL-02 MUST produce a change plan containing asset paths, dependency impact, data changes, implementation sequence, tests, recovery strategy and unresolved questions. Resolve blocking questions and obtain human approval before writes.
- DEL-03 MUST invalidate approval when the plan or relevant live baseline changes. Require separate authorization for publish/deployment; use development and test stages before production.
- DEL-04 MUST verify the resulting revision, review affected consumers and record release notes, errors and outstanding risks. Do not assume rollback of an app reverses data migrations.
- DEL-05 SHOULD monitor application failures, latency, integration health, capacity and relevant agent metrics; identify an owner and escalation path.
- Sources: https://success.outsystems.com/documentation/outsystems_developer_cloud/agentic_development/agentic_development_in_the_sdlc/ ; https://success.outsystems.com/documentation/outsystems_developer_cloud/deploying_assets/

## GOV — Knowledge and memory governance (team policy)
- GOV-01 MUST keep approved standards versioned in a canonical repository and ingest them into the shared knowledge bank using stable document IDs. Only the standards owner can approve normative changes.
- GOV-02 MUST keep project memories separate by bounded context; record ADRs, plans, errors, fixes, test evidence and releases with date, source and asset path. Label hypotheses as unverified.
- GOV-03 MUST inspect the live ODC model for current state. Approved standards govern desired behavior; historical memory explains previous decisions. If they conflict, report the discrepancy rather than silently overriding either.
- GOV-04 MUST retrieve relevant standards before planning. Cite rule IDs and sources in every plan. A memory summary is not a substitute for the original standard.
- GOV-05 MUST prevent automatic memory capture from including secrets or unauthorized data. Review retention, access, deletion and provider processing before enabling transcript capture.
- GOV-06 MUST close each change with release notes and verified memory updates; do not store proposed changes as completed work.
- Source: https://hindsight.ai/oss/developer/knowledge-banks

## Review and maintenance
Owner: repository owner. Review on ODC feature changes and at least quarterly (proposed cadence). This seed is not exhaustive or official OutSystems policy. Validate specific platform constraints against the current tenant and primary documentation. Record approved exceptions with scope, rationale, risk, owner and expiry.
