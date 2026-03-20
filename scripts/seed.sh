#!/usr/bin/env bash
# ============================================================================
# seed.sh — Bootstrap the Illuminate platform database
#
# Creates ONLY what is needed to log into the admin dashboard for the
# first time.  Everything else is configured through the admin UI:
#
#   Plans & pricing  →  Admin → Stripe → Sync Products from Stripe
#   Feature flags    →  Admin → Features
#   Tenant data      →  Created automatically when businesses register
#
# Usage:  bash scripts/seed.sh
# ============================================================================

set -euo pipefail

CONTAINER="${MONGO_CONTAINER:-illuminate-mongodb}"
MONGO_URI="mongodb://illuminate:illuminate_dev@localhost:27017/illuminate_platform?authSource=admin"

echo "=== Illuminate Bootstrap Seed ==="
echo ""

docker exec "$CONTAINER" mongosh "$MONGO_URI" --quiet --eval '
var now = new Date();

var existing = db.users.findOne({ email: "admin@illuminate.dev" });
if (!existing) {
  db.users.insertOne({
    email: "admin@illuminate.dev",
    name: "Super Admin",
    passwordHash: "$2a$12$xlRsO1/PlZejgrigOS1wa.u1xyU1Zw88fcP9L7bAkf.GhQjQ6O612",
    platformRole: "saas_admin",
    emailVerified: now,
    memberships: [],
    createdAt: now,
    updatedAt: now
  });
  print("   ok  saas_admin created  →  admin@illuminate.dev / admin123");
  print("   !!  Change this password immediately after first login.");
} else {
  print("   ok  saas_admin already exists, skipping.");
}
'

echo ""
echo "Bootstrap complete."
echo ""
echo "  Next steps:"
echo "  1.  npm run dev"
echo "  2.  Open http://localhost:3001  (admin dashboard)"
echo "  3.  Log in:  admin@illuminate.dev  /  admin123"
echo "  4.  Admin → Stripe → enter your STRIPE_SECRET_KEY → Test Connection"
echo "  5.  Admin → Stripe → Sync Products  (imports your plans from Stripe)"
echo "  6.  Admin → Plans  → set features & limits per plan"
echo ""
