#!/bin/bash
set -e
mkdir -p src specs
echo 'export const listOrders = () => [{ id: 1, total: 10 }];' > src/orders.mjs
# US-2 has no criterion on purpose.
cat > specs/2026-03-14-order-export.md <<'X'
# Spec: Order export
Spec ID: SPEC-01
Status: draft
Supersedes: none

## Problem and user
Shop owners copy orders by hand into a spreadsheet.

## Goals / Non-goals
Goal: orders as CSV. Non-goal: PDF export.

## User stories
- US-1: As a shop owner, I want my orders as CSV, so that I can open them in a spreadsheet.
- US-2: As a shop owner, I want to export only the orders of one month, so that I can do my monthly accounting.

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
