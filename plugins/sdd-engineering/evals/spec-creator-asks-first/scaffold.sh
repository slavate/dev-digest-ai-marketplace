#!/bin/bash
set -e
mkdir -p src
cat > AGENTS.md <<'X'
# Shop
One Node.js package. `src/orders.mjs` holds the orders, `src/page.mjs` renders the order list page.
X
echo 'export const listOrders = () => [{ id: 1, total: 10 }, { id: 2, total: 25 }];' > src/orders.mjs
echo 'import { listOrders } from "./orders.mjs"; export const page = () => `<ul>${listOrders().map((o) => `<li>${o.id}</li>`).join("")}</ul>`;' > src/page.mjs
