# GHALint

> Block risky GitHub Actions workflows, script injection, mutable tags, and token abuse in CI.

**Live Browser Tool, Rule Docs & Hosted Team Workspaces:** [https://ghalint.borean.dev](https://ghalint.borean.dev)

## Quick Start (CLI)

```bash
bun run src/cli.ts --help
```

## GitHub Action

```yaml
- uses: borean-dev/ghalint@v1
```

## Model Context Protocol (MCP) Server

Run natively over stdio under Node (`node` via the `.mcpb` Desktop Extension in Releases) or `bun run src/mcp.ts`:

- `audit_github_workflow`
- `harden_github_workflow`

## Zero Dependencies

Pure TypeScript engine and MCP stdio server — zero runtime npm dependencies.

## License

MIT — © 2026 [Borea](https://borean.dev)
