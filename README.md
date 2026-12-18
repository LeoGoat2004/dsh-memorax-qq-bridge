# MemoraX QQ Project Bridge

English | [简体中文](README.zh.md)

A DeepSeek Harness (DSH) plugin that binds each QQ group served by
[`@tencent-connect/dsh-qqbot`](https://github.com/tencent-connect/dsh-qqbot)
to its own [MemoraX](https://platform.memoraxai.com/) project, using a
project-scoped read/write API key.

**One QQ group → one project.** Unbound groups are rejected and never fall
back to the account's Default Project.

## Features

- `memorax_qq_search` — search the group's bound MemoraX project.
- `memorax_qq_remember` — save decisions, todos, pitfalls, or team facts.
- `memorax_qq_project_status` — show which project the current group uses.
- Reads the group from `dsh-qqbot`'s own session mapping, so QQ bot access
  settings and @-mention rules still control who can use it.
- Calls the official MemoraX API directly. No MemoraX Code dependency.

## Requirements

- DSH with Host plugin support (tested with Desktop `0.3.0-rc.4`).
- `@tencent-connect/dsh-qqbot` connected to a QQ group (tested with `0.5.6`).
- A MemoraX project and a read/write API key scoped to that project.
- Node.js 20.3+ for the namespace helper script.

## Install

1. Make sure the QQ bot can reply in your group.
2. Install this directory (the folder containing `package.json`) via
   **Plugins → Add plugin** in DSH Desktop, or with the CLI:

   ```bash
   npx @deepseek-ai/dsh plugin --profile <profile> add /absolute/path/to/dsh-memorax-qq-bridge
   ```

3. Create a MemoraX project and API key, then add the key under `refs` in your
   DSH credential file (`~/.dsh/.credentials.yaml`):

   ```yaml
   refs:
     MEMORAX_QQGROUP_ABC123: "<your read+write API key>"
   ```

4. Send `/bot-me` in the group to get its OpenID, then run:

   ```bash
   node scripts/qq-namespace.mjs <GROUP_OPENID>
   ```

5. Copy [`bindings.example.json`](bindings.example.json) to
   `~/.dsh/qq-memorax-bindings.json`, and fill in the namespace from step 4
   with the project ID, project name, and credential reference.
6. In the group, ask **“Which MemoraX project is this group bound to?”**

## Use

Mention the bot in the group:

- “What did we decide last time?” → search team memory
- “Remember: …” → write a decision, todo, pitfall, or note
- “Which project is this group bound to?” → show the binding

The Agent chooses when to call these tools; this is not an automatic
write-back hook.

For internals and limits, see [ARCHITECTURE.md](docs/ARCHITECTURE.md),
[SECURITY.md](SECURITY.md), and the [LICENSE](LICENSE).
