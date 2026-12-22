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
| [sdd-engineering](plugins/sdd-engineering/) | Spec-driven development: agents that write the spec, plan it, build it and verify the result. Installs the other three |
| [architecture-review](plugins/architecture-review/) | An agent that checks your changes against the architecture rules of your project |
| [research-tools](plugins/research-tools/) | An agent that answers one concrete question about your code or the web, with evidence |
| [engineering-paved-path](plugins/engineering-paved-path/) | Skills for React, Next.js, Fastify, architecture, testing and security |

A plugin installs the plugins it depends on:

```mermaid
flowchart TD
  sdd[sdd-engineering] --> arch[architecture-review]
  sdd --> research[research-tools]
  sdd --> base[engineering-paved-path]
  arch --> base
```

New here? Start with the example in [sdd-engineering](plugins/sdd-engineering/#example-from-an-idea-to-a-pull-request).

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
- [Plugins specification](docs/PLUGINS-SPEC.md) (in Ukrainian)
- [Site specification](docs/SITE-SPEC.md)

## License

[MIT](LICENSE)
