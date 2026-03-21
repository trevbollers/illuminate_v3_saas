#!/usr/bin/env bash
# =============================================================================
# db-setup.sh — Full database bootstrap for Illuminate V3 SaaS
#
# Recreates the complete database state from scratch. Idempotent — safe to run
# multiple times. Existing documents are skipped (matched by unique keys).
#
# Creates:
#   Platform DB (illuminate_platform):
#     - users collection + indexes
#     - tenants collection + indexes
#     - plans collection + indexes (empty — plans come from Stripe sync)
#     - featureflags collection + indexes
#     - saas_admin user (admin@illuminate.dev / admin123)
#     - Sample tenant "Acme Meat Co" with 2 locations
#     - Admin linked as owner of sample tenant
#
#   Tenant DB (tenant_acme_meat_co):
#     - ingredients collection + indexes
#     - products collection + indexes
#     - recipes collection + indexes
#     - inventorytransactions collection + indexes
#     - suppliers collection + indexes
#     - purchaseorders collection + indexes
#     - salesorders collection + indexes
#     - productionbatches collection + indexes
#     - Sample ingredient (Whole Packer Brisket)
#     - Sample product (Smoked Brisket — configurable)
#     - Sample recipe (Texas-Style Smoked Brisket)
#
# Usage:
#   bash scripts/db-setup.sh
#
# Prerequisites:
#   - Docker running with illuminate-mongodb container
#   - OR mongosh available locally with connection to MongoDB
# =============================================================================

set -euo pipefail

CONTAINER="${MONGO_CONTAINER:-illuminate-mongodb}"
MONGO_URI="mongodb://illuminate:illuminate_dev@localhost:27017/illuminate_platform?authSource=admin"
TENANT_URI="mongodb://illuminate:illuminate_dev@localhost:27017/tenant_acme_meat_co?authSource=admin"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()    { echo -e "${GREEN}  ✓${NC} $*"; }
section() { echo -e "\n${CYAN}── $* ──${NC}"; }
warn()    { echo -e "${YELLOW}  !${NC} $*"; }

echo ""
echo "========================================"
echo "  Illuminate V3 — Database Setup"
echo "========================================"

# ─────────────────────────────────────────────────────────────────────────────
# PLATFORM DATABASE
# ─────────────────────────────────────────────────────────────────────────────

section "Platform Database (illuminate_platform)"

echo "  Setting up collections, indexes, and seed data..."

docker exec "$CONTAINER" mongosh "$MONGO_URI" --quiet --eval '
var now = new Date();
var thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — users
// ═══════════════════════════════════════════════════════════════════════════

db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ "memberships.tenantId": 1 });
print("  ✓ users indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — tenants
// ═══════════════════════════════════════════════════════════════════════════

db.tenants.createIndex({ slug: 1 }, { unique: true });
db.tenants.createIndex({ owner: 1 });
db.tenants.createIndex({ "plan.status": 1 });
db.tenants.createIndex({ customDomain: 1 }, { sparse: true });
print("  ✓ tenants indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — plans
// ═══════════════════════════════════════════════════════════════════════════

db.plans.createIndex({ planId: 1 }, { unique: true });
db.plans.createIndex({ isActive: 1, sortOrder: 1 });
print("  ✓ plans indexes ready (collection empty — sync from Stripe)");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — featureflags
// ═══════════════════════════════════════════════════════════════════════════

db.featureflags.createIndex({ key: 1 }, { unique: true });
db.featureflags.createIndex({ enabled: 1 });
print("  ✓ featureflags indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — NextAuth collections
// ═══════════════════════════════════════════════════════════════════════════

db.accounts.createIndex({ provider: 1, providerAccountId: 1 }, { unique: true });
db.sessions.createIndex({ sessionToken: 1 }, { unique: true });
db.sessions.createIndex({ userId: 1 });
db.verificationtokens.createIndex({ identifier: 1, token: 1 }, { unique: true });
print("  ✓ NextAuth indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// DATA — saas_admin user
// ═══════════════════════════════════════════════════════════════════════════

var existingAdmin = db.users.findOne({ email: "admin@illuminate.dev" });
var adminId;

if (!existingAdmin) {
  var r = db.users.insertOne({
    email: "admin@illuminate.dev",
    name: "Super Admin",
    // bcrypt hash of "admin123" (12 rounds) — change after first login
    passwordHash: "$2a$12$xlRsO1/PlZejgrigOS1wa.u1xyU1Zw88fcP9L7bAkf.GhQjQ6O612",
    platformRole: "saas_admin",
    platformPermissions: [],
    emailVerified: now,
    memberships: [],
    createdAt: now,
    updatedAt: now
  });
  adminId = r.insertedId;
  print("  ✓ saas_admin created (admin@illuminate.dev / admin123)");
  print("    ⚠ Change this password after first login.");
} else {
  adminId = existingAdmin._id;
  // Ensure platformPermissions field exists on legacy records
  if (!existingAdmin.platformPermissions) {
    db.users.updateOne({ _id: adminId }, { $set: { platformPermissions: [] } });
  }
  print("  ✓ saas_admin already exists — skipped");
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Sample tenant: Acme Meat Co
// ═══════════════════════════════════════════════════════════════════════════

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
      branding: {
        primaryColor: "#DC2626",
        businessName: "Acme Meat Co"
      },
      features: {
        aiConfigurator: false,
        aiMrp: false,
        multiLocation: true,
        b2cStorefront: true
      },
      notifications: {
        emailAlerts: true,
        lowStockThreshold: 10
      }
    },
    locations: [
      {
        _id: new ObjectId(),
        name: "Main Plant",
        address: {
          street: "123 Industrial Blvd",
          city: "Austin",
          state: "TX",
          zip: "78701",
          country: "US"
        },
        type: "production",
        isActive: true
      },
      {
        _id: new ObjectId(),
        name: "Downtown Store",
        address: {
          street: "456 Main St",
          city: "Austin",
          state: "TX",
          zip: "78702",
          country: "US"
        },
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
  print("  ✓ Tenant: Acme Meat Co (2 locations, professional plan)");
} else {
  tenantId = existingTenant._id;
  print("  ✓ Tenant already exists — skipped");
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Link admin as owner of sample tenant
// ═══════════════════════════════════════════════════════════════════════════

var adminUser = db.users.findOne({ _id: adminId });
var hasMembership = (adminUser.memberships || []).some(function(m) {
  return m.tenantId.toString() === tenantId.toString();
});

if (!hasMembership) {
  db.users.updateOne(
    { _id: adminId },
    {
      $push: {
        memberships: {
          tenantId: tenantId,
          role: "owner",
          locationAccess: [],
          permissions: [],
          isActive: true,
          joinedAt: now
        }
      },
      $set: {
        activeTenantId: tenantId,
        updatedAt: now
      }
    }
  );
  print("  ✓ Admin linked as owner of Acme Meat Co");
} else {
  print("  ✓ Admin membership already exists — skipped");
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Sample feature flags
// ═══════════════════════════════════════════════════════════════════════════

var flags = [
  {
    key: "ai_menu_descriptions",
    name: "AI Menu Descriptions",
    description: "Generate product descriptions using Claude AI",
    enabled: true,
    rollout: { type: "plan_based", plans: ["professional", "enterprise"] }
  },
  {
    key: "multi_location",
    name: "Multi-Location Support",
    description: "Allow tenants to manage multiple business locations",
    enabled: true,
    rollout: { type: "plan_based", plans: ["professional", "enterprise"] }
  },
  {
    key: "advanced_analytics",
    name: "Advanced Analytics",
    description: "Detailed reporting and analytics dashboards",
    enabled: false,
    rollout: { type: "plan_based", plans: ["enterprise"] }
  },
  {
    key: "b2c_storefront",
    name: "B2C Storefront",
    description: "Public-facing storefront for direct-to-consumer sales",
    enabled: true,
    rollout: { type: "plan_based", plans: ["professional", "enterprise"] }
  },
  {
    key: "ai_mrp",
    name: "AI Material Requirements Planning",
    description: "AI-powered production planning and demand forecasting",
    enabled: false,
    rollout: { type: "plan_based", plans: ["enterprise"] }
  }
];

var flagsInserted = 0;
flags.forEach(function(flag) {
  if (!db.featureflags.findOne({ key: flag.key })) {
    db.featureflags.insertOne(Object.assign({}, flag, {
      createdAt: now,
      updatedAt: now
    }));
    flagsInserted++;
  }
});
if (flagsInserted > 0) {
  print("  ✓ " + flagsInserted + " feature flags created");
} else {
  print("  ✓ Feature flags already exist — skipped");
}

print("");
print("  Platform DB ready (" + db.users.countDocuments() + " users, " + db.tenants.countDocuments() + " tenants, " + db.featureflags.countDocuments() + " feature flags)");
'

# ─────────────────────────────────────────────────────────────────────────────
# TENANT DATABASE
# ─────────────────────────────────────────────────────────────────────────────

section "Tenant Database (tenant_acme_meat_co)"

echo "  Setting up collections, indexes, and seed data..."

docker exec "$CONTAINER" mongosh "$TENANT_URI" --quiet --eval '
var now = new Date();

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — ingredients
// ═══════════════════════════════════════════════════════════════════════════

db.ingredients.createIndex({ sku: 1 }, { unique: true });
db.ingredients.createIndex({ currentStock: 1, reorderPoint: 1 });
db.ingredients.createIndex({ category: 1 });
db.ingredients.createIndex({ createdAt: -1 });
print("  ✓ ingredients indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — products
// ═══════════════════════════════════════════════════════════════════════════

db.products.createIndex({ slug: 1 }, { unique: true });
db.products.createIndex({ sku: 1 }, { unique: true });
db.products.createIndex({ category: 1, isActive: 1 });
db.products.createIndex({ availableOnStorefront: 1, isActive: 1 });
db.products.createIndex({ createdAt: -1 });
print("  ✓ products indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — recipes
// ═══════════════════════════════════════════════════════════════════════════

db.recipes.createIndex({ createdAt: -1 });
db.recipes.createIndex({ category: 1 });
print("  ✓ recipes indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — inventorytransactions
// ═══════════════════════════════════════════════════════════════════════════

db.inventorytransactions.createIndex({ ingredientId: 1, createdAt: -1 });
db.inventorytransactions.createIndex({ type: 1 });
db.inventorytransactions.createIndex({ createdAt: -1 });
print("  ✓ inventorytransactions indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — suppliers
// ═══════════════════════════════════════════════════════════════════════════

db.suppliers.createIndex({ name: 1 });
db.suppliers.createIndex({ isActive: 1 });
print("  ✓ suppliers indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — purchaseorders
// ═══════════════════════════════════════════════════════════════════════════

db.purchaseorders.createIndex({ orderNumber: 1 }, { unique: true });
db.purchaseorders.createIndex({ supplier: 1 });
db.purchaseorders.createIndex({ status: 1 });
db.purchaseorders.createIndex({ createdAt: -1 });
print("  ✓ purchaseorders indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — salesorders
// ═══════════════════════════════════════════════════════════════════════════

db.salesorders.createIndex({ orderNumber: 1 }, { unique: true });
db.salesorders.createIndex({ status: 1 });
db.salesorders.createIndex({ "customer.email": 1 });
db.salesorders.createIndex({ createdAt: -1 });
print("  ✓ salesorders indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// INDEXES — productionbatches
// ═══════════════════════════════════════════════════════════════════════════

db.productionbatches.createIndex({ batchNumber: 1 }, { unique: true });
db.productionbatches.createIndex({ status: 1 });
db.productionbatches.createIndex({ recipeId: 1 });
db.productionbatches.createIndex({ createdAt: -1 });
print("  ✓ productionbatches indexes ready");

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Ingredients
// ═══════════════════════════════════════════════════════════════════════════

var ingredients = [
  {
    name: "Whole Packer Brisket",
    sku: "BRISKET-001",
    category: "meat",
    unit: "lb",
    currentStock: 250,
    reorderPoint: 50,
    reorderQty: 100,
    cost: { perUnit: 599, lastUpdated: now },
    allergens: [],
    storageRequirements: "refrigerated",
    isActive: true
  },
  {
    name: "Pork Shoulder (Bone-In)",
    sku: "PORK-SH-001",
    category: "meat",
    unit: "lb",
    currentStock: 180,
    reorderPoint: 40,
    reorderQty: 80,
    cost: { perUnit: 349, lastUpdated: now },
    allergens: [],
    storageRequirements: "refrigerated",
    isActive: true
  },
  {
    name: "St. Louis Style Spare Ribs",
    sku: "RIBS-STL-001",
    category: "meat",
    unit: "rack",
    currentStock: 60,
    reorderPoint: 15,
    reorderQty: 30,
    cost: { perUnit: 1299, lastUpdated: now },
    allergens: [],
    storageRequirements: "refrigerated",
    isActive: true
  },
  {
    name: "House Dry Rub",
    sku: "SPICE-RUB-001",
    category: "spice",
    unit: "oz",
    currentStock: 500,
    reorderPoint: 100,
    reorderQty: 200,
    cost: { perUnit: 25, lastUpdated: now },
    allergens: [],
    storageRequirements: "dry",
    isActive: true
  },
  {
    name: "Post Oak Wood Chunks",
    sku: "WOOD-OAK-001",
    category: "other",
    unit: "lb",
    currentStock: 400,
    reorderPoint: 100,
    reorderQty: 200,
    cost: { perUnit: 150, lastUpdated: now },
    allergens: [],
    storageRequirements: "dry",
    isActive: true
  },
  {
    name: "Natural Hog Casings",
    sku: "CASING-HOG-001",
    category: "casing",
    unit: "ft",
    currentStock: 1000,
    reorderPoint: 200,
    reorderQty: 500,
    cost: { perUnit: 15, lastUpdated: now },
    allergens: [],
    storageRequirements: "refrigerated",
    isActive: true
  },
  {
    name: "Butcher Paper (Pink)",
    sku: "PKG-PAPER-001",
    category: "packaging",
    unit: "roll",
    currentStock: 24,
    reorderPoint: 6,
    reorderQty: 12,
    cost: { perUnit: 3500, lastUpdated: now },
    allergens: [],
    storageRequirements: "dry",
    isActive: true
  }
];

var ingredientsInserted = 0;
ingredients.forEach(function(ing) {
  if (!db.ingredients.findOne({ sku: ing.sku })) {
    db.ingredients.insertOne(Object.assign({}, ing, {
      createdAt: now,
      updatedAt: now
    }));
    ingredientsInserted++;
  }
});
print("  ✓ " + ingredientsInserted + " ingredients created (" + (ingredients.length - ingredientsInserted) + " already existed)");

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Products
// ═══════════════════════════════════════════════════════════════════════════

var products = [
  {
    name: "Smoked Brisket",
    slug: "smoked-brisket",
    sku: "SMKD-BRSK-001",
    category: "beef",
    subcategory: "brisket",
    description: "Slow-smoked Texas-style brisket, 12-hour cook over post oak.",
    configurable: true,
    configOptions: [{
      name: "Size",
      type: "select",
      required: true,
      options: [
        { label: "Half (5-7 lbs)",  value: "half",  priceModifier: 0 },
        { label: "Full (12-15 lbs)", value: "full", priceModifier: 3500 }
      ]
    }],
    pricing: {
      basePrice: 2499,
      unit: "lb",
      wholesalePrice: 1999,
      bulkPricing: [{ minQty: 10, pricePerUnit: 2199 }]
    },
    images: [],
    tags: ["bbq", "smoked", "texas"],
    isActive: true,
    availableOnStorefront: true
  },
  {
    name: "Pulled Pork",
    slug: "pulled-pork",
    sku: "SMKD-PORK-001",
    category: "pork",
    subcategory: "shoulder",
    description: "14-hour smoked pork shoulder, hand-pulled. Perfect for sandwiches and platters.",
    configurable: true,
    configOptions: [{
      name: "Portion",
      type: "select",
      required: true,
      options: [
        { label: "1 lb",  value: "1lb",  priceModifier: 0 },
        { label: "3 lbs", value: "3lb",  priceModifier: 1800 },
        { label: "5 lbs", value: "5lb",  priceModifier: 3500 }
      ]
    }],
    pricing: {
      basePrice: 1499,
      unit: "lb",
      wholesalePrice: 1199,
      bulkPricing: [{ minQty: 20, pricePerUnit: 1099 }]
    },
    images: [],
    tags: ["bbq", "smoked", "pork"],
    isActive: true,
    availableOnStorefront: true
  },
  {
    name: "Smoked Spare Ribs",
    slug: "smoked-spare-ribs",
    sku: "SMKD-RIBS-001",
    category: "pork",
    subcategory: "ribs",
    description: "St. Louis-cut spare ribs with house dry rub, smoked low and slow.",
    configurable: true,
    configOptions: [{
      name: "Quantity",
      type: "select",
      required: true,
      options: [
        { label: "Half Rack",  value: "half",  priceModifier: 0 },
        { label: "Full Rack",  value: "full",  priceModifier: 1200 }
      ]
    }],
    pricing: {
      basePrice: 1899,
      unit: "each",
      wholesalePrice: 1499,
      bulkPricing: [{ minQty: 10, pricePerUnit: 1399 }]
    },
    images: [],
    tags: ["bbq", "smoked", "ribs"],
    isActive: true,
    availableOnStorefront: true
  },
  {
    name: "House Smoked Sausage",
    slug: "house-smoked-sausage",
    sku: "SMKD-SAUS-001",
    category: "pork",
    subcategory: "sausage",
    description: "Hand-linked sausage with house spice blend in natural hog casings.",
    configurable: false,
    configOptions: [],
    pricing: {
      basePrice: 1299,
      unit: "lb",
      wholesalePrice: 999,
      bulkPricing: [{ minQty: 15, pricePerUnit: 899 }]
    },
    images: [],
    tags: ["sausage", "smoked", "house-made"],
    isActive: true,
    availableOnStorefront: true
  }
];

var productsInserted = 0;
products.forEach(function(prod) {
  if (!db.products.findOne({ sku: prod.sku })) {
    db.products.insertOne(Object.assign({}, prod, {
      createdAt: now,
      updatedAt: now
    }));
    productsInserted++;
  }
});
print("  ✓ " + productsInserted + " products created (" + (products.length - productsInserted) + " already existed)");

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Recipes
// ═══════════════════════════════════════════════════════════════════════════

var brisketIng = db.ingredients.findOne({ sku: "BRISKET-001" });
var rubIng = db.ingredients.findOne({ sku: "SPICE-RUB-001" });
var oakIng = db.ingredients.findOne({ sku: "WOOD-OAK-001" });
var porkIng = db.ingredients.findOne({ sku: "PORK-SH-001" });

var recipes = [
  {
    name: "Texas-Style Smoked Brisket",
    description: "Classic central Texas brisket. Salt, pepper, post oak, time.",
    category: "beef",
    ingredients: [
      { ingredientId: brisketIng ? brisketIng._id : new ObjectId(), name: "Whole Packer Brisket", quantity: 14, unit: "lb", notes: "Select USDA Choice or higher" },
      { ingredientId: rubIng ? rubIng._id : new ObjectId(), name: "House Dry Rub", quantity: 4, unit: "oz", notes: "Apply generously on all sides" },
      { ingredientId: oakIng ? oakIng._id : new ObjectId(), name: "Post Oak Wood Chunks", quantity: 8, unit: "lb", notes: "Soak 30 min before use" }
    ],
    instructions: [
      { step: 1, description: "Trim brisket: remove hard fat, leave 1/4 inch fat cap.", duration: 20, temperature: null },
      { step: 2, description: "Apply dry rub generously on all sides. Rest 30 minutes at room temp.", duration: 30, temperature: null },
      { step: 3, description: "Preheat smoker to 225°F with post oak.", duration: 30, temperature: { value: 225, unit: "F" } },
      { step: 4, description: "Place brisket fat-side up. Smoke until internal temp hits 165°F (the stall).", duration: 360, temperature: { value: 225, unit: "F" } },
      { step: 5, description: "Wrap in butcher paper. Continue smoking until internal temp reaches 203°F.", duration: 300, temperature: { value: 225, unit: "F" } },
      { step: 6, description: "Rest wrapped brisket in cooler for minimum 1 hour before slicing.", duration: 60, temperature: null }
    ],
    yield: { quantity: 7, unit: "lb" },
    costPerUnit: 899,
    tags: ["bbq", "texas", "smoked"],
    isActive: true
  },
  {
    name: "Smoked Pulled Pork",
    description: "Low-and-slow pork shoulder for the ultimate pulled pork.",
    category: "pork",
    ingredients: [
      { ingredientId: porkIng ? porkIng._id : new ObjectId(), name: "Pork Shoulder (Bone-In)", quantity: 10, unit: "lb", notes: "Bone-in for better flavor" },
      { ingredientId: rubIng ? rubIng._id : new ObjectId(), name: "House Dry Rub", quantity: 3, unit: "oz", notes: "Heavy coating" },
      { ingredientId: oakIng ? oakIng._id : new ObjectId(), name: "Post Oak Wood Chunks", quantity: 6, unit: "lb", notes: "" }
    ],
    instructions: [
      { step: 1, description: "Score the fat cap in a crosshatch pattern.", duration: 10, temperature: null },
      { step: 2, description: "Apply dry rub. Wrap and refrigerate overnight.", duration: 5, temperature: null },
      { step: 3, description: "Bring to room temperature. Smoke at 225°F.", duration: 30, temperature: { value: 225, unit: "F" } },
      { step: 4, description: "Smoke until internal temp reaches 195-205°F. Spritz with apple cider vinegar every 2 hours.", duration: 840, temperature: { value: 225, unit: "F" } },
      { step: 5, description: "Rest 1 hour, then pull apart with forks or bear claws.", duration: 60, temperature: null }
    ],
    yield: { quantity: 6, unit: "lb" },
    costPerUnit: 599,
    tags: ["bbq", "pork", "pulled"],
    isActive: true
  }
];

var recipesInserted = 0;
recipes.forEach(function(recipe) {
  if (!db.recipes.findOne({ name: recipe.name })) {
    db.recipes.insertOne(Object.assign({}, recipe, {
      createdAt: now,
      updatedAt: now
    }));
    recipesInserted++;
  }
});
print("  ✓ " + recipesInserted + " recipes created (" + (recipes.length - recipesInserted) + " already existed)");

// ═══════════════════════════════════════════════════════════════════════════
// DATA — Sample supplier
// ═══════════════════════════════════════════════════════════════════════════

if (!db.suppliers.findOne({ name: "Hill Country Cattle Co" })) {
  db.suppliers.insertOne({
    name: "Hill Country Cattle Co",
    contactName: "Jake Thompson",
    email: "orders@hillcountrycattle.com",
    phone: "(512) 555-0142",
    address: {
      street: "890 Ranch Road",
      city: "Dripping Springs",
      state: "TX",
      zip: "78620",
      country: "US"
    },
    notes: "Primary beef supplier. USDA Choice and Prime. Delivery Tue/Thu.",
    isActive: true,
    createdAt: now,
    updatedAt: now
  });
  print("  ✓ Supplier: Hill Country Cattle Co");
} else {
  print("  ✓ Supplier already exists — skipped");
}

print("");
print("  Tenant DB ready (" + db.ingredients.countDocuments() + " ingredients, " + db.products.countDocuments() + " products, " + db.recipes.countDocuments() + " recipes, " + db.suppliers.countDocuments() + " suppliers)");
'

# ─────────────────────────────────────────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────────────────────────────────────────

echo ""
echo "========================================"
echo "  Database setup complete!"
echo "========================================"
echo ""
echo "  Databases:"
echo "    illuminate_platform    — users, tenants, featureflags, plans (empty)"
echo "    tenant_acme_meat_co    — ingredients, products, recipes, suppliers"
echo ""
echo "  Login:"
echo "    admin@illuminate.dev / admin123"
echo ""
echo "  Next steps:"
echo "    1. npm run dev"
echo "    2. Open http://localhost:3001  (admin portal)"
echo "    3. Admin → Stripe → connect keys → Sync Products"
echo "    4. Admin → Plans → configure features & limits"
echo ""
