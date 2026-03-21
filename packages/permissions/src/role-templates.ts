import { DEFAULT_ROLE_PERMISSIONS, ALL_PERMISSIONS } from "./permissions";
import { flattenTreeToArray } from "./tree-utils";
import { PLATFORM_PERMISSION_TREE } from "./trees/platform";

/**
 * A role template defines a named set of permissions.
 * Built-in templates are defined in code. Custom roles
 * can be stored in the database using the same shape.
 */
export interface RoleTemplate {
  /** Role identifier (e.g., "owner", "saas_admin") */
  id: string;
  /** Human-readable name */
  label: string;
  /** Description for the role editor UI */
  description: string;
  /** Numeric level for hierarchy comparison (higher = more powerful) */
  level: number;
  /** The set of permissionKey strings this role grants */
  permissions: readonly string[];
  /** Whether this is a built-in role (cannot be deleted) */
  builtIn: boolean;
  /** Which scope this role applies to */
  scope: "platform" | "tenant";
}

// ─── All platform permission keys ────────────────────────────────────────────

const ALL_PLATFORM_PERMISSIONS = flattenTreeToArray(PLATFORM_PERMISSION_TREE);

// ─── Platform Role Templates ─────────────────────────────────────────────────

export const PLATFORM_ROLE_TEMPLATES: Record<string, RoleTemplate> = {
  saas_super_admin: {
    id: "saas_super_admin",
    label: "Super Admin",
    description: "Full platform access — all permissions on all features. Bypasses all permission checks.",
    level: 100,
    permissions: ALL_PLATFORM_PERMISSIONS,
    builtIn: true,
    scope: "platform",
  },
  saas_admin: {
    id: "saas_admin",
    label: "Admin",
    description: "Manage tenants, billing, and plans. Cannot modify platform settings, feature flags, or roles.",
    level: 80,
    permissions: [
      "platform.dashboard.read",
      "platform.tenants.read",
      "platform.tenants.write",
      "platform.tenants.subscription.read",
      "platform.tenants.subscription.write",
      "platform.tenants.usage.read",
      "platform.tenants.members.read",
      "platform.tenants.members.write",
      "platform.billing.read",
      "platform.billing.write",
      "platform.plans.read",
      "platform.plans.write",
      "platform.stripe.read",
    ],
    builtIn: true,
    scope: "platform",
  },
  saas_viewer: {
    id: "saas_viewer",
    label: "Viewer",
    description: "Read-only access to all platform data. Cannot modify anything.",
    level: 20,
    permissions: [
      "platform.dashboard.read",
      "platform.tenants.read",
      "platform.tenants.subscription.read",
      "platform.tenants.usage.read",
      "platform.tenants.members.read",
      "platform.billing.read",
      "platform.plans.read",
      "platform.features.read",
      "platform.stripe.read",
      "platform.roles.read",
      "platform.settings.read",
    ],
    builtIn: true,
    scope: "platform",
  },
};

// ─── Tenant Role Templates ───────────────────────────────────────────────────

export const TENANT_ROLE_TEMPLATES: Record<string, RoleTemplate> = {
  owner: {
    id: "owner",
    label: "Owner",
    description: "Complete access to all features. Bypasses all permission checks.",
    level: 100,
    permissions: ALL_PERMISSIONS,
    builtIn: true,
    scope: "tenant",
  },
  admin: {
    id: "admin",
    label: "Admin",
    description: "Full operational access. Can manage team, billing, and all features except organization settings.",
    level: 80,
    permissions: DEFAULT_ROLE_PERMISSIONS.admin,
    builtIn: true,
    scope: "tenant",
  },
  manager: {
    id: "manager",
    label: "Manager",
    description: "Operations lead. Can create, edit, and manage most features. Cannot delete or access billing.",
    level: 60,
    permissions: DEFAULT_ROLE_PERMISSIONS.manager,
    builtIn: true,
    scope: "tenant",
  },
  staff: {
    id: "staff",
    label: "Staff",
    description: "Day-to-day operations. Can view and create records but cannot manage or delete.",
    level: 40,
    permissions: DEFAULT_ROLE_PERMISSIONS.staff,
    builtIn: true,
    scope: "tenant",
  },
  viewer: {
    id: "viewer",
    label: "Viewer",
    description: "Read-only access across all features.",
    level: 20,
    permissions: DEFAULT_ROLE_PERMISSIONS.viewer,
    builtIn: true,
    scope: "tenant",
  },
};
