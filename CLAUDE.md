## Keep functions focused

Each function should be a logical unit that is understandable and verifiable on its own. It is much harder to understand a logical unit that spans multiple pages. Excessively long functions are often a sign of poorly structured code.

## Phaser

Before changing Phaser code, read the relevant chapters in the [local Phaser Guide](docs/phaser/README.md) and check the [project audit](docs/phaser-audit.md) for known issues. Verify version-sensitive APIs against the installed Phaser types and source. Use the [Phaser reference index](docs/phaser.txt) or the `phaser-docs` MCP server when available for additional API details and examples. Use pnpm and pnpx for commands shown in the guide.
