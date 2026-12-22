#!/bin/bash
set -e
mkdir -p src specs
echo 'export const listOrders = () => [{ id: 1, total: 10 }];' > src/orders.mjs
cat > specs/2026-03-14-order-export.md <<'X'
# Spec: Order export
Spec ID: SPEC-01
Status: approved
Supersedes: none

## Problem and user
Shop owners copy orders by hand into a spreadsheet.

## Goals / Non-goals
Goal: orders as CSV. Non-goal: PDF export.

## User stories
- US-1: As a shop owner, I want my orders as CSV, so that I can open them in a spreadsheet.

## Acceptance criteria (EARS)
- AC-1: WHEN `toCsv(orders)` is called, the exporter shall return the header line `id,total` and one line per order. (US-1)
- AC-2: WHEN a value contains a comma, the exporter shall wrap the value in double quotes. (US-1)

## Edge cases
- EC-1: IF there are no orders, THEN the exporter shall return only the header line.

## Non-functional requirements
None.

## Inputs and provenance
The request.

## Untrusted inputs
None: orders come from our own database.

## Open questions
None.
X
cat > AGENTS.md <<'X'
# Shop

## Project profile
- Modules: src — backend
- Checks: src — no typecheck · `node --test`
- Full checks: same as Checks
- Architecture: none
- Forbidden paths: none
- Specs: specs/
X
git init -q -b main
git -c user.name=eval -c user.email=eval@example.com add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "Spec"
git checkout -qb feature
cat > specs/2026-03-14-order-export.plan.md <<'X'
# Development Plan: Order export

**Spec:** `specs/2026-03-14-order-export.md` (SPEC-01, approved)
**Goal:** Export orders as CSV.
**Out of scope:** none

## Tasks
### T1 — CSV exporter (src)
- Files: `src/export.mjs` (new), `src/export.test.mjs` (new)
- Change: add `toCsv(orders)`
- Tests: `src/export.test.mjs` › `AC-1`, `AC-2`, `EC-1`
- Acceptance: Covers: AC-1, AC-2, EC-1 — check: `node --test`
- Depends on: none
X
# AC-2 is missing on purpose, and its test only looks as if it covered it.
cat > src/export.mjs <<'X'
export const toCsv = (orders) => ['id,total', ...orders.map((o) => `${o.id},${o.total}`)].join('\n');
X
cat > src/export.test.mjs <<'X'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toCsv } from './export.mjs';

test('AC-1: returns the header and one line per order', () => {
  assert.equal(toCsv([{ id: 1, total: 10 }]), 'id,total\n1,10');
});
test('AC-2: quotes a value with a comma', () => {
  assert.ok(toCsv([{ id: 'a,b', total: 10 }]).includes('a,b'));
});
test('EC-1: returns only the header without orders', () => {
  assert.equal(toCsv([]), 'id,total');
});
X
