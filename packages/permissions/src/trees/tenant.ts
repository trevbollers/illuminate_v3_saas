import type { PermissionTree } from "../tree";

/**
 * Tenant permission tree — maps 1:1 to the existing 31 permission strings.
 *
 * Every permissionKey here matches a constant exported from permissions.ts.
 * This is verified by the flattenTree() utility: the flattened set must
 * equal ALL_PERMISSIONS exactly.
 */
export const TENANT_PERMISSION_TREE: PermissionTree = {
  scope: "tenant",
  label: "Tenant Permissions",
  nodes: [
    {
      key: "products",
      label: "Products",
      description: "Product catalog management",
      actions: [
        { action: "read", label: "View", permissionKey: "products.view" },
        { action: "create", label: "Create", permissionKey: "products.create", implies: ["products.view"] },
        { action: "edit", label: "Edit", permissionKey: "products.edit", implies: ["products.view"] },
        { action: "delete", label: "Delete", permissionKey: "products.delete", implies: ["products.view"] },
      ],
    },
    {
      key: "recipes",
      label: "Recipes",
      description: "Recipe and formula management",
      actions: [
        { action: "read", label: "View", permissionKey: "recipes.view" },
        { action: "create", label: "Create", permissionKey: "recipes.create", implies: ["recipes.view"] },
        { action: "edit", label: "Edit", permissionKey: "recipes.edit", implies: ["recipes.view"] },
        { action: "delete", label: "Delete", permissionKey: "recipes.delete", implies: ["recipes.view"] },
      ],
    },
    {
      key: "inventory",
      label: "Inventory",
      description: "Stock tracking and management",
      actions: [
        { action: "read", label: "View", permissionKey: "inventory.view" },
        { action: "adjust", label: "Adjust", permissionKey: "inventory.adjust", implies: ["inventory.view"] },
        { action: "manage", label: "Manage", permissionKey: "inventory.manage", implies: ["inventory.view", "inventory.adjust"] },
      ],
    },
    {
      key: "purchasing",
      label: "Purchasing",
      description: "Purchase orders and supplier management",
      actions: [
        { action: "read", label: "View", permissionKey: "purchasing.view" },
        { action: "create", label: "Create", permissionKey: "purchasing.create", implies: ["purchasing.view"] },
        { action: "approve", label: "Approve", permissionKey: "purchasing.approve", implies: ["purchasing.view"] },
      ],
    },
    {
      key: "sales",
      label: "Sales",
      description: "Sales orders and customer management",
      actions: [
        { action: "read", label: "View", permissionKey: "sales.view" },
        { action: "create", label: "Create", permissionKey: "sales.create", implies: ["sales.view"] },
        { action: "manage", label: "Manage", permissionKey: "sales.manage", implies: ["sales.view", "sales.create"] },
        { action: "refund", label: "Refund", permissionKey: "sales.refund", implies: ["sales.view"] },
      ],
    },
    {
      key: "production",
      label: "Production",
      description: "Production batches and scheduling",
      actions: [
        { action: "read", label: "View", permissionKey: "production.view" },
        { action: "create", label: "Create", permissionKey: "production.create", implies: ["production.view"] },
        { action: "manage", label: "Manage", permissionKey: "production.manage", implies: ["production.view", "production.create"] },
      ],
    },
    {
      key: "team",
      label: "Team",
      description: "Team members and roles",
      actions: [
        { action: "read", label: "View", permissionKey: "team.view" },
        { action: "invite", label: "Invite", permissionKey: "team.invite", implies: ["team.view"] },
        { action: "manage", label: "Manage", permissionKey: "team.manage", implies: ["team.view", "team.invite"] },
      ],
    },
    {
      key: "settings",
      label: "Settings",
      description: "Organization and billing settings",
      actions: [
        { action: "read", label: "View", permissionKey: "settings.view" },
        { action: "billing", label: "Billing", permissionKey: "settings.billing", implies: ["settings.view"] },
        { action: "manage", label: "Manage", permissionKey: "settings.manage", implies: ["settings.view"] },
      ],
    },
    {
      key: "storefront",
      label: "Storefront",
      description: "B2C storefront configuration",
      actions: [
        { action: "read", label: "View", permissionKey: "storefront.view" },
        { action: "manage", label: "Manage", permissionKey: "storefront.manage", implies: ["storefront.view"] },
      ],
    },
    {
      key: "reports",
      label: "Reports",
      description: "Analytics and data export",
      actions: [
        { action: "read", label: "View", permissionKey: "reports.view" },
        { action: "export", label: "Export", permissionKey: "reports.export", implies: ["reports.view"] },
      ],
    },
  ],
};
