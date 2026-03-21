"use client";

import * as React from "react";
import { ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "../lib/utils";
import { Checkbox } from "./checkbox";

// ─── Types (mirrored from @illuminate/permissions/tree to avoid cross-package dep) ───

interface ActionDef {
  action: string;
  label: string;
  permissionKey: string;
  implies?: string[];
}

interface PermissionNode {
  key: string;
  label: string;
  description?: string;
  actions: readonly ActionDef[];
  children?: readonly PermissionNode[];
}

interface PermissionTree {
  scope: "platform" | "tenant";
  label: string;
  nodes: readonly PermissionNode[];
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

/** Collect all permissionKeys that are implied by any currently-granted permission. */
function getImpliedKeys(
  nodes: readonly PermissionNode[],
  granted: Set<string>,
): Set<string> {
  const implied = new Set<string>();

  function walk(nodeList: readonly PermissionNode[]) {
    for (const node of nodeList) {
      for (const action of node.actions) {
        if (granted.has(action.permissionKey) && action.implies) {
          for (const imp of action.implies) {
            implied.add(imp);
          }
        }
      }
      if (node.children) walk(node.children);
    }
  }

  walk(nodes);
  return implied;
}

/** Get all permission keys under a node (including children). */
function getAllNodeKeys(node: PermissionNode): string[] {
  const keys = node.actions.map((a) => a.permissionKey);
  if (node.children) {
    for (const child of node.children) {
      keys.push(...getAllNodeKeys(child));
    }
  }
  return keys;
}

// ─── PermissionTreeEditor ──────────────────────────────────────────────────────

export interface PermissionTreeEditorProps {
  /** The permission tree definition to render. */
  tree: PermissionTree;
  /** Currently granted permission keys. */
  value: string[];
  /** Called when permissions change. */
  onChange: (permissions: string[]) => void;
  /** If true, checkboxes are disabled. */
  readOnly?: boolean;
}

export function PermissionTreeEditor({
  tree,
  value,
  onChange,
  readOnly = false,
}: PermissionTreeEditorProps) {
  const granted = React.useMemo(() => new Set(value), [value]);
  const implied = React.useMemo(
    () => getImpliedKeys(tree.nodes, granted),
    [tree.nodes, granted],
  );

  const handleToggle = React.useCallback(
    (permissionKey: string, action: ActionDef, checked: boolean) => {
      const next = new Set(granted);
      if (checked) {
        next.add(permissionKey);
        if (action.implies) {
          for (const imp of action.implies) {
            next.add(imp);
          }
        }
      } else {
        next.delete(permissionKey);
      }
      onChange(Array.from(next));
    },
    [granted, onChange],
  );

  const handleBulkToggle = React.useCallback(
    (keys: string[], checked: boolean) => {
      const next = new Set(granted);
      if (checked) {
        for (const k of keys) next.add(k);
      } else {
        for (const k of keys) next.delete(k);
      }
      onChange(Array.from(next));
    },
    [granted, onChange],
  );

  return (
    <div className="space-y-0.5">
      {tree.nodes.map((node) => (
        <TreeNodeRow
          key={node.key}
          node={node}
          granted={granted}
          implied={implied}
          onToggle={handleToggle}
          onBulkToggle={handleBulkToggle}
          readOnly={readOnly}
          depth={0}
        />
      ))}
    </div>
  );
}

// ─── TreeNodeRow ───────────────────────────────────────────────────────────────

interface TreeNodeRowProps {
  node: PermissionNode;
  granted: Set<string>;
  implied: Set<string>;
  onToggle: (key: string, action: ActionDef, checked: boolean) => void;
  onBulkToggle: (keys: string[], checked: boolean) => void;
  readOnly: boolean;
  depth: number;
}

function TreeNodeRow({
  node,
  granted,
  implied,
  onToggle,
  onBulkToggle,
  readOnly,
  depth,
}: TreeNodeRowProps) {
  const [expanded, setExpanded] = React.useState(true);
  const hasChildren = node.children && node.children.length > 0;

  // Node-level check state (for the row-level checkbox)
  const allKeys = getAllNodeKeys(node);
  const checkedCount = allKeys.filter((k) => granted.has(k)).length;
  const allChecked = checkedCount === allKeys.length && allKeys.length > 0;
  const someChecked = checkedCount > 0 && !allChecked;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 transition-colors",
          depth > 0 && "ml-6",
        )}
      >
        {/* Expand/collapse for nodes with children */}
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-muted"
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        {/* Row-level checkbox to toggle all permissions in this node */}
        <Checkbox
          checked={allChecked}
          indeterminate={someChecked}
          disabled={readOnly}
          onCheckedChange={(checked) => onBulkToggle(allKeys, checked)}
        />

        {/* Node label */}
        <span
          className="min-w-[120px] text-sm font-medium cursor-default"
          title={node.description}
        >
          {node.label}
        </span>

        {/* Action checkboxes */}
        <div className="ml-auto flex items-center gap-4">
          {node.actions.map((action) => {
            const isGranted = granted.has(action.permissionKey);
            const isImplied = !isGranted && implied.has(action.permissionKey);
            const isChecked = isGranted || isImplied;

            return (
              <label
                key={action.permissionKey}
                className="flex items-center gap-1.5 text-xs"
              >
                <Checkbox
                  checked={isChecked}
                  disabled={readOnly || isImplied}
                  onCheckedChange={(checked) =>
                    onToggle(action.permissionKey, action, checked)
                  }
                  className={cn(isImplied && "opacity-60")}
                />
                <span
                  className={cn(
                    "select-none",
                    isImplied ? "text-muted-foreground" : "text-foreground",
                  )}
                >
                  {action.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Children */}
      {hasChildren && expanded && (
        <div>
          {node.children!.map((child) => (
            <TreeNodeRow
              key={child.key}
              node={child}
              granted={granted}
              implied={implied}
              onToggle={onToggle}
              onBulkToggle={onBulkToggle}
              readOnly={readOnly}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
