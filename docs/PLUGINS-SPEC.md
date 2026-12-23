# Специфікація: плагіни SDD, research та architecture review

Статус: реалізовано у версіях 1.0.0.

Агентів і скіли не пишемо з нуля: переносимо їх із `.claude/` репозиторію `dev-digest` і прибираємо прив'язку до DevDigest. Чотири плагіни-скелети вже є й зареєстровані в `marketplace.json`.

## Плагіни (усі стають 1.0.0)
- **engineering-paved-path**, база без залежностей. Скіли:
  - React і Next.js: `react-best-practices`, `frontend-ui-architecture` (містить правила для Next.js App Router)
  - backend: `fastify-best-practices`, `onion-architecture`
  - тести й безпека: `react-testing-library`, `unit-testing`, `security`
- **research-tools**, без залежностей: read-only агент `researcher`.
- **architecture-review**, залежить від бази: узагальнений агент `architecture-reviewer`. Агент підвантажує два архітектурні скіли з бази.
- **sdd-engineering**, залежить від трьох інших: агенти `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`; скіли `run-plan`, `workflow-retro`, `engineering-insights`; evals; `COMPATIBILITY.md` з мінімальними версіями.

## Граф залежностей
Стрілка веде від плагіна до того, від чого він залежить. Підпис пояснює, навіщо потрібна залежність.

```mermaid
flowchart TD
  sdd["<b>sdd-engineering</b><br/>агенти: spec-creator, implementation-planner,<br/>implementer, plan-verifier<br/>скіли: run-plan, workflow-retro,<br/>engineering-insights"]
  arch["<b>architecture-review</b><br/>агент: architecture-reviewer"]
  research["<b>research-tools</b><br/>агент: researcher"]
  base["<b>engineering-paved-path</b><br/>скіли: react-best-practices, frontend-ui-architecture,<br/>fastify-best-practices, onion-architecture,<br/>react-testing-library, unit-testing, security"]

  sdd -->|"^1.0.0 · перевірка архітектури в run-plan"| arch
  sdd -->|"^1.0.0 · факти для spec і плану"| research
  sdd -->|"^1.0.0 · скіли для плану й коду"| base
  arch -->|"^1.0.0 · два архітектурні скіли"| base
```

## Залежності та скіли
- Усі залежності мають діапазон `^1.0.0` і ставляться автоматично. Після merge ставимо тег кожному плагіну: `<name>--v1.0.0`.
- Спільний скіл лежить лише в базі, викликаємо його з namespace: `engineering-paved-path:react-best-practices`. Перевірено на тестових плагінах: агент бачить скіл з іншого плагіна.
- Не переносимо: product specs, secrets, cache, інструкції DevDigest, а також `zod`, `drizzle`, `postgresql`, `typescript-expert`, `mermaid-diagram` (поза обсягом першого релізу) і `next-best-practices` (ліцензії не знайдено, власний скіл не пишемо).
- `fastify-best-practices` має ліцензію MIT, копіюємо з приміткою про автора. Скіли з навчального репозиторію теж під MIT (Ivan Lapa).

## Як це працює разом
1. `spec-creator` ставить питання, потім пише spec; факти за потреби шукає `researcher`. Користувач затверджує spec.
2. `implementation-planner` робить план, користувач комітить його поруч зі spec.
3. `/sdd-engineering:run-plan SPEC-NN`: `implementer` → `architecture-reviewer` → перевірки → `plan-verifier`, з обмеженою кількістю кіл виправлень.
4. `/sdd-engineering:workflow-retro` вручну: вартість, помилки, пропозиції змін.

## Що змінити під час перенесення
- Замість шляхів DevDigest агенти отримують явні inputs: модулі, команди перевірок, архітектурні правила, заборонені шляхи. `run-plan` збирає їх з аргументів або `AGENTS.md` проєкту; якщо чогось бракує, питає.
- Скрипти викликаємо через `${CLAUDE_SKILL_DIR}`. `workflow-stats.mjs` має знаходити агентів у плагіні; його тест додаємо в CI.
- `pr-self-review.mjs` не переносимо: замість нього `git diff` і команди проєкту.
- Плагінні агенти ігнорують `permissionMode` і `hooks`: `implementer` питатиме дозвіл на правки, а заборона commit/push діє лише як інструкція. Пишемо це в README.
- `implementer` сам пише тести з назвами `AC-n`, окремого `test-writer` немає. `plan-verifier` використовує ці тести як докази.
- **Evals:** наявні в dev-digest не покривають цих чотирьох агентів, тож пишемо по одному кейсу на агента для `claude plugin eval`. Приклад: planner відмовляється планувати за draft spec. Запуск вручну, бо витрачає токени.

## Документи
- `sdd-engineering/README.md`: схема процесу, ролі, inputs, приклад запуску.
- `CHANGELOG.md` у кожному плагіні: з діапазонами версій зміни бази впливають на інші плагіни.
- Оновлюємо README решти плагінів, кореневий README, `COST-BASELINE.md` і `RELEASES.md` (теги стають обов'язковими).
- `version` лишається в `plugin.json`. Поля `owner` у плагіна немає, його роль виконує `author`; `owner` є лише в marketplace.

## Порядок і перевірка
- База → research-tools → architecture-review → sdd-engineering.
- `claude plugin validate --strict`, тести, evals, встановлення `sdd-engineering` з локального marketplace (мають підтягнутися три залежності), пробний прогін на маленькій фічі.
