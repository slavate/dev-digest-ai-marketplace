# dev-digest AI marketplace

A marketplace of [Claude Code](https://code.claude.com/docs/en/plugins/overview) plugins.

## Install

```shell
claude plugin marketplace add slavate/dev-digest-ai-marketplace
claude plugin install <plugin>@dev-digest
```

## Plugins

| Plugin | What it is for |
| --- | --- |
| [engineering-paved-path](plugins/engineering-paved-path/) | Recommended defaults and conventions for everyday engineering work |
| [research-tools](plugins/research-tools/) | Researching technical topics and summarising findings with sources |
| [architecture-review](plugins/architecture-review/) | Reviewing system design and architecture decisions |
| [sdd-engineering](plugins/sdd-engineering/) | Spec-driven development, from specification to plan to implementation |

All four plugins are skeletons for now: they install, but have no components yet.

## Update

Auto-update is off by default for this marketplace. Turn it on in `/plugin` under **Marketplaces**, or update by hand:

```shell
claude plugin update <plugin>@dev-digest
```

## Documentation

- [Contributing](CONTRIBUTING.md)
- [Plugin guidelines](docs/PLUGIN-GUIDELINES.md)
- [Releases](docs/RELEASES.md)
- [Security](docs/SECURITY.md)
- [Cost baseline](docs/COST-BASELINE.md)
- [Site specification](docs/SITE-SPEC.md)

## License

[MIT](LICENSE)
