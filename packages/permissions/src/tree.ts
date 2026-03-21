/**
 * Permission tree type definitions.
 *
 * The tree is a code-only structure that defines what permissions exist,
 * how they're grouped, and what actions are available on each feature.
 * Storage and transport remain flat string arrays (e.g. "products.view").
 */

/**
 * An action that can be performed on a permission node.
 */
export interface ActionDef {
  /** Action identifier (e.g., "read", "write", "delete") */
  action: string;
  /** Human-readable label for UI */
  label: string;
  /**
   * The flat permission string this resolves to.
   * This is the key stored in the JWT, MongoDB, and used in hasPermission() checks.
   * E.g., key="products", action="read" => permissionKey="products.view"
   */
  permissionKey: string;
  /**
   * Permission keys that this action implies.
   * Granting "sales.manage" auto-includes "sales.view" and "sales.create".
   * Resolved at template-build-time, not at check-time.
   */
  implies?: string[];
}

/**
 * A node in the permission tree representing a feature area.
 */
export interface PermissionNode {
  /** Unique key for this node (e.g., "products", "platform.tenants.members") */
  key: string;
  /** Human-readable label for UI display */
  label: string;
  /** Description shown as tooltip in the role editor */
  description?: string;
  /** Available actions on this node */
  actions: readonly ActionDef[];
  /** Child nodes (sub-features) */
  children?: readonly PermissionNode[];
}

/**
 * A complete permission tree for a scope (platform or tenant).
 */
export interface PermissionTree {
  /** Identifies which admin level this tree applies to */
  scope: "platform" | "tenant";
  /** Human-readable label */
  label: string;
  /** Root nodes of the tree */
  nodes: readonly PermissionNode[];
}
