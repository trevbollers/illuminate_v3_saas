"use client";

import { useState, useMemo } from "react";
import { Shield, RotateCcw, Save } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@illuminate/ui/src/components/card";
import { Badge } from "@illuminate/ui/src/components/badge";
import { Button } from "@illuminate/ui/src/components/button";
import { Input } from "@illuminate/ui/src/components/input";
import { Label } from "@illuminate/ui/src/components/label";
import { Separator } from "@illuminate/ui/src/components/separator";
import { PermissionTreeEditor } from "@illuminate/ui/src/components/permission-tree-editor";
import { cn } from "@illuminate/ui/src/lib/utils";
import {
  PLATFORM_ROLE_TEMPLATES,
  type RoleTemplate,
} from "@illuminate/permissions/src/role-templates";
import { PLATFORM_PERMISSION_TREE } from "@illuminate/permissions/src/trees/platform";

export default function PlatformRolesPage() {
  const roleTemplates = useMemo(
    () => Object.values(PLATFORM_ROLE_TEMPLATES).sort((a, b) => b.level - a.level),
    [],
  );

  const [selectedRoleId, setSelectedRoleId] = useState(roleTemplates[0]?.id ?? "");
  const [editedPermissions, setEditedPermissions] = useState<
    Record<string, string[]>
  >(() => {
    const initial: Record<string, string[]> = {};
    for (const role of roleTemplates) {
      initial[role.id] = [...role.permissions];
    }
    return initial;
  });

  const selectedRole = roleTemplates.find((r) => r.id === selectedRoleId);
  const currentPermissions = editedPermissions[selectedRoleId] ?? [];

  const originalPermissions = useMemo(() => {
    const orig = PLATFORM_ROLE_TEMPLATES[selectedRoleId];
    return orig ? [...orig.permissions] : [];
  }, [selectedRoleId]);

  const hasChanges = useMemo(() => {
    const current = new Set(currentPermissions);
    const original = new Set(originalPermissions);
    if (current.size !== original.size) return true;
    for (const p of current) {
      if (!original.has(p)) return true;
    }
    return false;
  }, [currentPermissions, originalPermissions]);

  const handleReset = () => {
    setEditedPermissions((prev) => ({
      ...prev,
      [selectedRoleId]: [...originalPermissions],
    }));
  };

  const handleSave = () => {
    // TODO: POST to API when backend is wired up
    console.log(`Saving role ${selectedRoleId}:`, currentPermissions);
    alert(`Role "${selectedRole?.label}" saved with ${currentPermissions.length} permissions.`);
  };

  const isSuperAdmin = selectedRoleId === "saas_super_admin";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Roles</h1>
        <p className="text-muted-foreground">
          Manage platform admin roles and their permissions.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Role list */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Roles</CardTitle>
            <CardDescription>
              Select a role to view and edit its permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 p-3">
            {roleTemplates.map((role) => {
              const isSelected = role.id === selectedRoleId;
              const permCount = (editedPermissions[role.id] ?? []).length;

              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRoleId(role.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors",
                    isSelected
                      ? "bg-primary/10 border border-primary/20"
                      : "hover:bg-muted/50",
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Shield className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{role.label}</span>
                      {role.builtIn && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          Built-in
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {role.description}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {permCount} permission{permCount !== 1 ? "s" : ""}
                      {" · "}Level {role.level}
                    </p>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Permission editor */}
        <Card className="col-span-8">
          {selectedRole ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Editing: {selectedRole.label}
                    </CardTitle>
                    <CardDescription>{selectedRole.description}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleReset}
                      disabled={!hasChanges}
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                      Reset
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={!hasChanges}
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      Save
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4">
                {isSuperAdmin ? (
                  <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
                    <Shield className="h-5 w-5 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                        Super Admin
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        This role has all permissions and bypasses all permission checks.
                        Permissions cannot be modified.
                      </p>
                    </div>
                  </div>
                ) : (
                  <PermissionTreeEditor
                    tree={PLATFORM_PERMISSION_TREE}
                    value={currentPermissions}
                    onChange={(perms) =>
                      setEditedPermissions((prev) => ({
                        ...prev,
                        [selectedRoleId]: perms,
                      }))
                    }
                    readOnly={isSuperAdmin}
                  />
                )}
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">Select a role to edit.</p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
