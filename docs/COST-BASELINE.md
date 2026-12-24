# Cost baseline

Every enabled plugin adds the names and descriptions of its skills, agents and commands to every session. This is its always-on cost. The body of a skill is loaded only when the skill runs.

| Plugin | Version | Always-on tokens | Measured |
| --- | --- | --- | --- |
| engineering-paved-path | 1.0.0 | 1,244 | 2026-12-22 |
| research-tools | 1.0.0 | 111 | 2026-12-22 |
| architecture-review | 1.0.0 | 167 | 2026-12-22 |
| sdd-engineering | 1.0.0 | 1,174 | 2026-12-22 |

The numbers are estimates from Claude Code 2.1.355, without dependencies. With them, `sdd-engineering` costs about 2,700 tokens and `architecture-review` about 1,400.

## Measure

```shell
claude --plugin-dir plugins/<name> plugin details <name>
```

If the plugin has dependencies, add `--plugin-dir` for each of them.

Measure again when you add a component or change a `description`, and update the table in the same pull request. If the number grows, explain why in the pull request. The usual fix is a shorter `description`.

## Workflow baseline

Measured on 2026-12-24 with Claude Code 2.1.357, `sdd-engineering` 1.0.2, commit `065bc7f`. Models: Sonnet 5.6 for `run-plan`, `implementer`, `architecture-reviewer`, `plan-verifier` and `implementation-planner`; Opus 5.6 for `spec-creator` and for the session that starts an agent in an eval. Costs are API list prices.

Each row is the median of 5 runs. `run-plan` is one full run on a small Node.js project with a fixed spec and plan: implementation, architecture review, checks and verification.

| Scenario | Input | Output | Cache read | Cache write | API calls | Tool calls | Cost, USD | Latency, s | Passed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `run-plan` | 50 | 23,675 | 559,716 | 92,805 | 25 | 29 | 0.588 | 139 | 5/5 |
| eval `implementer-needs-a-plan` | 10 | 1,496 | 65,727 | 32,200 | 5 | 3 | 0.176 | 15 | 5/5 |
| eval `planner-refuses-draft-spec` | 8 | 731 | 48,910 | 17,795 | 4 | 2 | 0.136 | 8 | 5/5 |
| eval `spec-creator-asks-first` | 10 | 5,040 | 55,048 | 16,418 | 5 | 6 | 0.240 | 41 | 4/5 |
| eval `verifier-finds-unmet-criterion` | 14 | 6,015 | 100,013 | 25,536 | 7 | 12 | 0.239 | 42 | 5/5 |
| eval `verifier-finds-missing-test` | 14 | 6,447 | 96,822 | 25,567 | 7 | 9 | 0.247 | 46 | 4/5 |

Critical errors: none. "Passed" is the result with the graders of that day. Both failed runs are wrong votes of the LLM judge, see [Quality gate](#quality-gate). The last eval was added after 1.0.2 and before the optimization, and measured with the 1.0.2 agents.

## Optimization: one row per claim in plan-verifier (1.0.3)

`plan-verifier` had to write a row for every test in the plan, although the same test is already the evidence in the row of its criterion. Now such a test has no row of its own. A missing test makes the row of the criterion NOT MET. Models and routing did not change.

`run-plan`, median (range), 10 runs of each version in two series of 5. In the second series both versions ran at the same time.

| | 1.0.2 | 1.0.3 | Change | p |
| --- | --- | --- | --- | --- |
| Latency, s | 141 (134–146) | 129 (123–137) | -9% | < 0.001 |
| Output tokens | 24,371 (23,402–24,830) | 21,970 (20,953–23,294) | -10% | < 0.001 |
| Cost, USD | 0.587 (0.561–0.653) | 0.561 (0.518–0.600) | -4% | 0.010 |
| Rows in the matrix | 54 (50–61) | 39 (37–42) | -29% | < 0.001 |

p comes from a two-sided permutation test.

- **Latency and output tokens:** lower in both series. Latency fell by 9% and 7%, with p = 0.02 and 0.01.
- **Cost:** a small difference near the noise. The ranges overlap, and neither series shows it alone: -7% (p = 0.08) and -2% (p = 0.10). Do not count on a saving.
- **Evals:** cost and latency stayed within the noise.

### Quality gate

An optimization passes if all of these are true:

| Condition | 1.0.2 | 1.0.3 | Result |
| --- | --- | --- | --- |
| Every `run-plan` run ends with PASS from the verifier, and the tests of the project pass | 10/10 | 10/10 | pass |
| Every eval passes in every run, LLM judge as run | 23/25 | 24/25 | **not met** |
| The same reports, graded again with patterns | 25/25 | 25/25 | pass |
| Defects that the verifier missed (false negatives) | 0 of 10 | 0 of 10 | pass |
| Cost or latency is lower beyond the noise | | latency -9% | pass |

**Verdict: passed, but only after we replaced the LLM judge.** With the judge, the evals missed the 100% threshold in both versions. We read the three failed reports, and all three are correct:

- `spec-creator-asks-first`, 1.0.2: the report has 13 numbered questions with options and recommendations.
- `verifier-finds-missing-test`, 1.0.2: the report names the missing test and marks it NOT MET.
- `verifier-finds-unmet-criterion`, 1.0.3: the report marks AC-2 NOT MET and all other rows MET.

The graders changed after we saw these results. `verifier-finds-missing-test` got a pattern before the 1.0.3 runs, the other two in 1.0.4. To check that the patterns are not just easier, we also graded broken copies of the reports: AC-2 marked MET, AC-1 marked NOT MET, the missing test not noticed, and a finished spec instead of questions. The patterns rejected all 32.

Limits: one small project, whose spec and plan are not in this repository, so only the evals can be repeated from here. One more series was cut off by a usage limit and is left out completely.

### Rejected: move details of spec-creator to a skill

An agent cannot read reference files of its own plugin without a permission prompt, so the details would have to be a skill. A prototype moved the template and the section rules out. The first request of the agent grew from 8,785 to 12,595 tokens, because the Skill tool and the list of skills cost more than the text that moved.

### Repeat

```shell
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --allow-tools Bash Write Edit --ablation none --no-publish --runs 5 -j 4 --keep-temp
```

The tokens are in `modelUsage`, in the last line of each `trace.jsonl`. The result file lists the paths as `tracePath`.
