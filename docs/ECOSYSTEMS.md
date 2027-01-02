# Whitecastle AI after 1.0.0

Decision brief · 2027-01-02 · Baseline [v1.0.0](https://github.com/WhitecastlePT/whitecastle-ai/tree/v1.0.0) at `7b9be76`

**Recommendation.** Improve the morning review and project handoff using the current Node.js core. Keep a second memory service and a workflow server off the default installation path. Test new retrieval methods only against a measured baseline. This is a proposal. No integration, model download or dependency is enabled.

Open [the architecture explorer](architecture-1.0.html) locally in a browser. It works offline and contains a snapshot of the [27 goals](VISION.md). Select a scenario and a component to inspect its evidence. The 13 implemented, 13 partial and one planned goals differ in size. The historical PNG depicts an earlier release.

## What happens at the keyboard

```mermaid
flowchart TD
  Start[wcai in any directory] --> Scope[Current project or all projects]
  Scope --> Brief[Local tasks, recent decisions and reviewed handoff]
  Scope --> Search[Recall by topic and linked Markdown]
  Scope --> Approval{Read local Git?}
  Approval -->|Yes| Git[Counts, HEAD and handoff comparison]
  Approval -->|No| Local[Local results]
  Git --> Local
  Brief --> Local
  Search --> Local
  Local --> Select[Choose project and provider]
  Select --> Preview[Inspect the actual context]
  Preview -->|Approve once| Model[Provider with native permissions]
  Preview -->|Decline| Stop[No transfer]
  Model --> Review[Human reviews session summary]
  Review -->|Explicit save| Vault[Project Markdown]
  Vault --> Brief
  Shell[Shell workflow with git_status] --> Grant{Run bundled MCP tool?}
  Grant -->|Yes| Counts[Counts only]
  Counts --> Consent{Share this handoff?}
  Consent -->|Yes| Role[First Ollama role]
  Consent -->|Remove| Task[Review task alone]
```

The left path shows actions a person can take in sequence. It does not imply a shared transcript. The separate workflow path has a narrower data contract.

| Morning question | Current action | What remains unknown |
| --- | --- | --- |
| What did I leave open? | In the local prompt use `/all`, then `/brief`. It includes open checkboxes regardless of age, recent decision lines and the latest eligible session. | The brief checks up to 200 notes per project. File modification time cannot establish when a decision was actually made. |
| Which projects changed? | Use `/git` and approve local Git inspection. From the shell use `wcai brief --git` for trusted roots. | Clean working files can coexist with new commits. The comparison uses a saved commit marker or a weaker time signal. It never proves remote synchronization or passing tests. |
| What did we decide about authentication? | `/use demo`, then `/find authentication`. Substitute the registered ID and relevant terms. | Keyword retrieval can miss synonyms. A selected search result is not automatically passed to chat. |
| What documentation is stale? | Search for recorded documentation tasks and compare the reviewed summary with current Git state. | No general code-to-document coverage check exists. An unrecorded problem may be invisible. |
| Continue yesterday's work with another provider | Choose a project, inspect its summary and use `/chat` for the preferred provider. For another adapter use `/exit`, enter the registered source directory and run `wcai chat --provider claude`. Inspect the actual preview. | Provider session IDs and private transcripts do not transfer. The provider may independently access its working directory. |

Evidence in the release tree: [routing](https://github.com/WhitecastlePT/whitecastle-ai/blob/v1.0.0/conversation.js), [brief and Git](https://github.com/WhitecastlePT/whitecastle-ai/blob/v1.0.0/workspace.js), [context](https://github.com/WhitecastlePT/whitecastle-ai/blob/v1.0.0/context.js), [workflow](https://github.com/WhitecastlePT/whitecastle-ai/blob/v1.0.0/workflow.js).

## Eleven ecosystems reviewed

The first column links to primary evidence. The rest is an engineering assessment for WCAI. Local hosting alone does not establish offline operation. Effort estimates describe the proposed experiment and its recurring burden. License labels refer to the inspected upstream source, not a clearance for redistribution. Recheck the chosen revision, plugins and models before reuse.

| Ecosystem and source | Gap and possible interface | Local operation and exposure | License snapshot | Decision, effort and upkeep |
| --- | --- | --- | --- | --- |
| [OpenClaw memory](https://docs.openclaw.ai/concepts/memory.md) | Separate daily observations from durable decisions in existing Markdown. | Local files work offline. Broad ingestion could expose private notes to a model. | [MIT](https://github.com/openclaw/openclaw/blob/main/LICENSE) | Adopt the distinction within WCAI. Low effort. Maintain legacy note readers. |
| [OpenCode permissions](https://opencode.ai/docs/permissions/) | Display tool, resource, audience and duration together. | Local policy is possible. Shell and model actions still have independent access. Persistent wildcard approvals would widen access. | [MIT](https://github.com/anomalyco/opencode) | Adopt one-time review wording. Low effort. Maintain denial tests per adapter. |
| [LangGraph JS](https://docs.langchain.com/oss/javascript/langgraph/interrupts) | [Checkpoints](https://docs.langchain.com/oss/javascript/langgraph/persistence) can support interrupted multi-step work. | A local state store can work offline. Persisted inputs may contain private text. Replaying a step can repeat effects. | [MIT](https://github.com/langchain-ai/langgraphjs) | Trial the pattern with a local progress record only after observing interrupted jobs. Medium effort. Maintain expiry and replay protection. |
| [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm) | Compare workspace document retrieval with selected WCAI references. | Local inference is possible. A second index duplicates source material and revocation work. | [MIT](https://github.com/Mintplex-Labs/anything-llm/blob/master/LICENSE) | Benchmark on synthetic documents only. Medium effort. Maintain dataset and deletion checks. |
| [Mem0](https://docs.mem0.ai/open-source/overview) | Compare semantic recall with SQLite FTS5 using a disposable adapter. | Library defaults include external LLM and embedding services. Explicit local replacements and outbound isolation are needed for a private trial. | [Apache-2.0](https://github.com/mem0ai/mem0) | Conditional benchmark only. High effort. Maintain embedding versions, storage and removal. |
| [Letta](https://github.com/letta-ai/letta) | Persistent agent state could track changing decisions. | Local server available. A separate writable memory can diverge from reviewed Markdown. Model routing still matters. | Apache-2.0 | Defer integration. High effort. A second state store needs reconciliation and backup. |
| [Open WebUI](https://github.com/open-webui/open-webui) | Optional browser interaction with Ollama. | Self-hosted offline operation is possible. Another interface may keep chat history outside the vault. | [Open WebUI License, branding terms](https://github.com/open-webui/open-webui/blob/main/LICENSE) | Leave independent. Medium effort for a bridge. Maintain access control and upgrades. |
| [CrewAI](https://github.com/crewAIInc/crewAI) | Compare event-driven flows with sequential roles. | Local orchestration is possible. Tool calls and model routes need separate review. | [MIT](https://github.com/crewAIInc/crewAI/blob/main/LICENSE) | Defer. High effort for a Python bridge. Maintain a second runtime and permission mapping. |
| [Microsoft AutoGen](https://github.com/microsoft/autogen) | Historical reference for handoffs. Upstream directs new users to [Microsoft Agent Framework](https://github.com/microsoft/agent-framework). | Local code can invoke remote services. Agent exchange may retain full transcripts. | [MIT code](https://github.com/microsoft/autogen/blob/main/LICENSE-CODE), separate documentation terms | Avoid new coupling to the archived project. High maintenance and migration risk. |
| [Dify](https://github.com/langgenius/dify) | Visual workflows and retrieval pipelines could inform a future review UI. | Docker deployment is possible. Services, logs and provider calls extend the data boundary. | [Apache-2.0 at reviewed main](https://github.com/langgenius/dify/blob/main/LICENSE) | Study interaction design only. High integration effort. Maintain services, credentials and upgrades. |
| [n8n](https://github.com/n8n-io/n8n) | Optional scheduled brief via a future read-only interface. | Self-hosting is possible. Execution logs and external connectors can disclose project data. | [Sustainable Use and separate enterprise terms](https://github.com/n8n-io/n8n/blob/master/LICENSE.md) | Defer. Medium effort. Maintain scheduler, credentials and logs. Background work must never imply consent to share. |

## Proposed sequence and decision tests

### 1.1 candidate · A morning review that can be checked

Use the local brief and recall paths first. Each line should identify the project, source, date basis and uncertainty. Distinguish open work, recent edits, recorded decisions and handoff freshness. Preserve the existing all-project local view and a single-project transfer boundary. Do not query remotes or start a model to generate the brief.

Test two projects with the same task title, an old open task, a newly edited old decision, a clean tree ahead of the saved commit, missing Git, a withheld session and a documentation task. Every claim must point to a source or state what is unknown. A denied Git check must still permit a notes-only review. Compare Portuguese and English questions against the same facts.

### 1.2 candidate · Reviewed evidence for one role

Offer a user-selected project handoff, selected decision excerpts and optional Git freshness to the first role. Reuse current context screening and byte limits. Present each source, destination and final serialized message. Removing an item must regenerate the preview. Require fresh approval when input changes. Do not attach raw diffs, transcripts, personal notes or imports by default.

Test a stale reference, a switched project, a denied transfer and a malicious note. Compare exact transmitted bytes to the preview and ensure the next role receives only the separately reviewed handoff. Preserve the current [MCP tool confirmation boundary](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### Later experiment · Measure retrieval before adding infrastructure

Build 20 synthetic questions with Portuguese and English variants over three isolated projects. Label expected source IDs and include unanswerable cases. Compare direct recall and FTS5 first. Measure correct source in the top three, false answers, cross-project leakage, cold-start time, memory and disk use. Only trial a local semantic candidate if baseline misses warrant it. Reject any candidate that crosses scope, calls a remote endpoint or fails revocation. Require a reproducible gain before adding a service.

### Decisions to keep open

- Resolve the repository license before describing community reuse terms. No license was selected by this review.
- Keep fresh-account and physical second-computer trials visible in the [roadmap](../ROADMAP.md).
- Maintain Windows, Linux and WSL2. macOS, editor plugins and unattended synchronization still need separate evidence and scope decisions.
- Recheck upstream licenses and maintenance before any implementation. Research did not execute third-party code or send project data to these ecosystems.
