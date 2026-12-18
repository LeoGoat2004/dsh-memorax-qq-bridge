# Security

## Sensitive data

Never open a public issue with:

- MemoraX API keys or DSH credential files;
- real QQ group OpenIDs or QQ user OpenIDs;
- your `~/.dsh/qq-memorax-bindings.json` file;
- raw QQ group conversations or memory contents you consider private.

The plugin stores only a credential **reference** in its binding registry. API
key values belong in the DSH credential store and are resolved on demand. Do
not put an API key in `cordis.patch.yml`, this repository, or a ticket.

## Reporting a vulnerability

Use GitHub's **Security → Report a vulnerability** flow for the repository
where this plugin is published. Include the affected version and a minimal
reproduction with secrets, personal data, and real group IDs removed.

## Scope

This bridge is an integration layer. It does not replace the access controls
of `@tencent-connect/dsh-qqbot`, the DSH permission model, or the permissions
of the MemoraX API key. Review those controls before using team memory in a
real group.
