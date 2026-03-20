#!/usr/bin/env bash
# ============================================================================
# seed.sh — Bootstrap the Illuminate platform database
#
# Creates:
#   - saas_admin user (required to access the admin dashboard)
#   - Sample tenant "Acme Meat Co" with two locations (useful for dev/testing)
#   - Sample products & ingredients in the tenant DB
#
# Does NOT create plans — plans come from Stripe via Admin → Stripe → Sync.
# Run that sync after seeding to populate the plans collection.
#
# Usage:  bash scripts/seed.sh
# ============================================================================

set -euo pipefail

CONTAINER="${MONGO_CONTAINER:-illuminate-mongodb}"
MONGO_URI="mongodb://illuminate:illuminate_dev@localhost:27017/illuminate_platform?authSource=admin"
TENANT_URI="mongodb://illuminate:illuminate_dev@localhost:27017/tenant_acme_meat_co?authSource=admin"

echo "=== Illuminate Bootstrap Seed ==="
echo ""

# --- Platform database ---
echo "Seeding platform database..."

docker exec "$CONTAINER" mongosh "$MONGO_URI" --quiet --eval '
var now = new Date();
var thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

// ── saas_admin user ──────────────────────────────────────────────────────────
var existingAdmin = db.users.findOne({ email: "admin@illuminate.dev" });
var adminId;
if (!existingAdmin) {
  var r = db.users.insertOne({
    email: "admin@illuminate.dev",
    name: "Super Admin",
    // bcrypt hash of "admin123" — change immediately after first login
    passwordHash: "$2a$12$xlRsO1/PlZejgrigOS1wa.u1xyU1Zw88fcP9L7bAkf.GhQjQ6O612",
    platformRole: "saas_admin",
    emailVerified: now,
    memberships: [],
    createdAt: now,
    updatedAt: now
  });
  adminId = r.insertedId;
  print("   ok  saas_admin created  (admin@illuminate.dev / admin123)");
  print("   !!  Change this password after first login.");
} else {
  adminId = existingAdmin._id;
  print("   ok  saas_admin already exists, skipping.");
}

// ── Sample tenant ────────────────────────────────────────────────────────────
// NOTE: plan.planId is "professional" — a placeholder until you run
// Admin → Stripe → Sync Products to create the real Plan documents.
var existingTenant = db.tenants.findOne({ slug: "acme-meat-co" });
var tenantId;
if (!existingTenant) {
  var r2 = db.tenants.insertOne({
    name: "Acme Meat Co",
    slug: "acme-meat-co",
    owner: adminId,
    plan: {
      planId: "professional",
      status: "active",
      currentPeriodEnd: thirtyDays,
      addOns: []
    },
    settings: {
      branding: { primaryColor: "#DC2626", businessName: "Acme Meat Co" },
      features: { aiConfigurator: false, aiMrp: false, multiLocation: true, b2cStorefront: true },
      notifications: { emailAlerts: true, lowStockThreshold: 10 }
    },
    locations: [
      {
        _id: new ObjectId(),
        name: "Main Plant",
        address: { street: "123 Industrial Blvd", city: "Austin", state: "TX", zip: "78701", country: "US" },
        type: "production",
        isActive: true
      },
      {
        _id: new ObjectId(),
        name: "Downtown Store",
        address: { street: "456 Main St", city: "Austin", state: "TX", zip: "78702", country: "US" },
        type: "retail",
        isActive: true
      }
    ],
    status: "active",
    onboardingStep: 999,
    createdAt: now,
    updatedAt: now
  });
  tenantId = r2.insertedId;
  print("   ok  Sample tenant: Acme Meat Co (2 locations, professional plan)");
} else {
  tenantId = existingTenant._id;
  print("   ok  Sample tenant already exists, skipping.");
}

// Add admin as owner of the sample tenant
var adminUser = db.users.findOne({ _id: adminId });
var hasMembership = (adminUser.memberships || []).some(function(m) {
  return m.tenantId.toString() === tenantId.toString();
});
if (!hasMembership) {
  db.users.updateOne(
    { _id: adminId },
    {
      $push: { memberships: { tenantId: tenantId, role: "owner", locationAccess: [], permissions: [], isActive: true, joinedAt: now } },
      $set: { activeTenantId: tenantId, updatedAt: now }
    }
  );
  print("   ok  Admin added as owner of Acme Meat Co");
}

print("");
print("Platform DB ready.");
'

# --- Tenant database ---
echo ""
echo "Seeding tenant database (tenant_acme_meat_co)..."

docker exec "$CONTAINER" mongosh "$TENANT_URI" --quiet --eval '
var now = new Date();

if (!db.ingredients.findOne({ sku: "BRISKET-001" })) {
  db.ingredients.insertOne({
    name: "Whole Packer Brisket", sku: "BRISKET-001",
    category: "meat", unit: "lb", currentStock: 250,
    reorderPoint: 50, reorderQty: 100,
    cost: { perUnit: 599, lastUpdated: now },
    allergens: [], storageRequirements: "refrigerated",
    isActive: true, createdAt: now, updatedAt: now
  });
  print("   ok  Ingredient: Whole Packer Brisket");
} else {
  print("   ok  Sample ingredient already exists, skipping.");
}

if (!db.products.findOne({ sku: "SMKD-BRSK-001" })) {
  db.products.insertOne({
    name: "Smoked Brisket", slug: "smoked-brisket", sku: "SMKD-BRSK-001",
    category: "beef", subcategory: "brisket",
    description: "Slow-smoked Texas-style brisket, 12-hour cook over post oak.",
    configurable: true,
    configOptions: [{
      name: "Size", type: "select", required: true,
      options: [
        { label: "Half (5-7 lbs)",  value: "half", priceModifier: 0 },
        { label: "Full (12-15 lbs)", value: "full", priceModifier: 3500 }
      ]
    }],
    pricing: { basePrice: 2499, unit: "lb", wholesalePrice: 1999, bulkPricing: [{ minQty: 10, pricePerUnit: 2199 }] },
    images: [], tags: ["bbq", "smoked", "texas"],
    isActive: true, availableOnStorefront: true,
    createdAt: now, updatedAt: now
  });
  print("   ok  Product: Smoked Brisket");
} else {
  print("   ok  Sample product already exists, skipping.");
}

print("");
print("Tenant DB ready.");
'

echo ""
echo "=== Seed complete ==="
echo ""
echo "  Login:  admin@illuminate.dev  /  admin123"
echo ""
echo "  To load plans, open the admin dashboard and go to:"
echo "    Admin → Stripe → enter STRIPE_SECRET_KEY → Test Connection"
echo "    Admin → Stripe → Sync Products"
echo "    Admin → Plans  → set features & limits per plan"
echo ""
