# Architecture

## Scope

The DSH bridge resolves a QQ group to one project and rejects unbound requests. Group resolution alone cannot authorize a person to approve a change or accept a task.

```text
QQ group (dsh-qqbot) → group session → namespace → project binding → project API key
```

## Module boundaries

| Module | Responsibility | Does not do |
| --- | --- | --- |
| `src/index.ts` | Registers DSH tools; validates arguments; renders compact, bounded results for the model | Keep state, store secrets, or read QQ messages directly |
| `src/qq-session.ts` | Reads dsh-qqbot's `sessionIds`; derives an opaque group namespace | Decide who may join a QQ group; duplicate QQ access rules |
| `src/binding-registry.ts` | Loads the user registry; resolves namespace → `projectId`/`projectName`/`credentialRef`; rejects unbound namespaces | Decide which MemoraX project an API key belongs to |
| `src/memorax-client.ts` | Calls the official REST API; validates response shapes; polls async Add status | Mint keys or manage projects |
| `src/config.ts` | Defaults, path expansion, URL normalization, timeouts | Contain deployment-specific IDs |

The package has no build step and only uses Node built-ins.

## QQ bot integration

`@tencent-connect/dsh-qqbot` admits a message after its own access rules and
@-mention gate, creates or resumes the group's DSH session, and maintains:

```text
qqbot:<appId>:group:<groupOpenId> → <DSH sessionId>
```

in `~/.dsh-qqbot/model-prefs.json`. The bridge reads this mapping on every tool
call using `exec.agent.id`. It deliberately has **no second group list**:
disabling or allowlisting a QQ group in **QQ 机器人** therefore still controls
whether a message reaches the Agent in the first place. The bridge adds only
the project/key association on top of that admitted session.

The plugin is not coupled to a QQ bot UI component. Its three tools are
available to the same DSH Agent sessions that receive QQ messages, and
`memorax_qq_project_status` lets a group ask which project it is bound to.

## Resolution order

1. `exec.agent.id` is the DSH session id.
2. Look it up in `dsh-qqbot`'s `sessionIds` store.
   - Match: compute `sha256(groupOpenId)[:16]` → `namespace` with the configured
     prefix (`t4-qqgroup-` by default). The raw group OpenID is not sent to
     MemoraX.
   - No match (for example a DSH Web session): use `defaultNamespace` from the
     registry. This is explicitly for local inspection of the known project.
     Without it the call fails.
3. Look up `registry.bindings[namespace]`. It must provide non-empty
   `projectId` and `credentialRef`; `projectName` is for clear tool output.
   Missing/invalid binding → throw before any HTTP call.
4. Resolve `credentialRef` from the DSH credential store. Missing value → throw
   before any HTTP call.
5. Use that API key for both Add and Search. MemoraX scopes an API key to one
   project, so the key — not a request parameter — selects the project.
   `user_id = namespace` selects the memory subject inside that project.

The registry is read per call, so adding a binding or rotating a credential
does not require editing plugin code. Credentials are resolved per call too.

## Read and write path

- **Search**: `POST /v1/memories/search` with
  `{ user_id: namespace, query, mode: "fast", output_mode: "summary", top_k }`.
  Only bounded id/memory/time/score/source fields are returned to the Agent.
- **Remember**: `POST /v1/memories/add` with `async_mode: true`,
  `content_type: "work"`, `mode: "default"`, one self-contained user message,
  and `metadata.source = "dsh-qqbot-team-memory"`. Then poll
  `GET /v1/memories/add/status/{task_id}` until `success` or `failed` (bounded
  by `pollTimeoutMs`). A still-running task is reported as `processing`, never
  as saved.
- **Project status**: returns only namespace/projectId/projectName from the
  binding; it reads no memory and makes no HTTP call.

All memory content is stored in MemoraX. The plugin keeps no local transcript
or secondary memory database, so the project UI and the Agent read the same
source of truth.

## Isolation and failure rules

- Different QQ groups compute different namespaces.
- A namespace with no registry binding fails closed; it does not fall back to
  the account-level Default Project key.
- The registry stores only credential **references**, never key values.
- No API key appears in tool parameters, tool results, prompts, logs written
  by this plugin, or the package.
- The tool result includes the project name, so a user can see which project
  answered.

## Explicit non-goals (v0.2)

- Auto-creating MemoraX projects/keys when a new QQ group is added. The
  published memory API has no project-management endpoint; the operator
  creates the project key in Console and records its binding.
- Automatic writeback after every message. Tools are invoked by the Agent
  from their descriptions; this avoids storing every chat line and respects
  the "do not remember sensitive or unconfirmed content" rule.
- Role-based write permissions inside a QQ group. Currently any member the QQ
  bot admits can ask the Agent to remember something.
- Versioning, conflict resolution, supersession, and true forgetting. The
  public API snapshot exposes Add/Add-status/Search only.
