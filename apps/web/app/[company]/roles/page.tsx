"use client";

import { useCallback, useEffect, useState } from "react";
import { authClient, useActiveOrganization, useSession } from "@/lib/auth-client";
import { canManage, fetchOrgRoles, type OrgRole } from "@/lib/org";
import { statements } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/toast";

const DEFAULT_ROLES: { role: string; summary: string }[] = [
  { role: "owner", summary: "For whoever created the organization. Full control." },
  { role: "billing", summary: "Access to payment management." },
];

// Resources an org admin can grant when creating a role at runtime.
const GRANTABLE: Record<string, readonly string[]> = {
  project: statements.project,
  billing: statements.billing,
  member: statements.member,
  invitation: statements.invitation,
};

function RolePermissionFields({
  value,
  onChange,
}: {
  value: Record<string, string[]>;
  onChange: (value: Record<string, string[]>) => void;
}) {
  return (
    <>
      {Object.entries(GRANTABLE).map(([resource, actions]) => (
        <FieldSet key={resource} className="gap-2">
          <FieldLegend className="font-mono text-xs! text-muted-foreground">
            {resource}
          </FieldLegend>
          <ToggleGroup
            multiple
            value={value[resource] ?? []}
            onValueChange={(values) =>
              onChange({ ...value, [resource]: values })
            }
          >
            {actions.map((action) => (
              <ToggleGroupItem
                key={action}
                value={action}
                size="sm"
                className="font-mono"
              >
                {action}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FieldSet>
      ))}
    </>
  );
}

export default function RolesPage() {
  const { data: session } = useSession();
  const { data: activeOrg, isPending } = useActiveOrganization();
  const [dynamicRoles, setDynamicRoles] = useState<OrgRole[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingRole, setEditingRole] = useState<OrgRole | null>(null);
  const [editName, setEditName] = useState("");
  const [editSelected, setEditSelected] = useState<Record<string, string[]>>({});
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingRole, setDeletingRole] = useState<OrgRole | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const manages = canManage(me?.role);

  const reload = useCallback(async () => {
    if (!activeOrg) return;
    setDynamicRoles(await fetchOrgRoles(activeOrg.id));
  }, [activeOrg]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (isPending) {
    return (
      <div className="flex max-w-4xl flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-4 w-48" />
                </div>
                {i === 0 && <Separator />}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-8 w-8" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-28" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-40" />
            </div>
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-8 w-28" />
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!activeOrg) {
    return (
      <p className="text-sm text-muted-foreground">
        Select or create an organization to manage roles.
      </p>
    );
  }

  function openEdit(role: OrgRole) {
    setEditingRole(role);
    setEditName(role.role);
    setEditSelected(
      Object.fromEntries(
        Object.keys(GRANTABLE).map((resource) => [
          resource,
          role.permission[resource] ?? [],
        ])
      )
    );
    setEditError(null);
  }

  async function createRole(event: React.FormEvent) {
    event.preventDefault();
    if (!roleName.trim() || busy || !activeOrg) return;
    const permission = Object.fromEntries(
      Object.entries(selected).filter(([, actions]) => actions.length > 0)
    );
    if (Object.keys(permission).length === 0) {
      setError("Select at least one permission for the role.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: createError } = await authClient.organization.createRole({
      role: roleName.trim().toLowerCase(),
      permission,
      organizationId: activeOrg.id,
    });
    setBusy(false);
    if (createError) {
      setError(createError.message ?? "Could not create the role.");
      return;
    }
    setRoleName("");
    setSelected({});
    setCreateOpen(false);
    toast.add({ title: "Role created.", type: "success" });
    void reload();
  }

  async function saveRole(event: React.FormEvent) {
    event.preventDefault();
    if (!editingRole || editBusy || !activeOrg) return;
    const permission = Object.fromEntries(
      Object.entries(editSelected).filter(([, actions]) => actions.length > 0)
    );
    if (Object.keys(permission).length === 0) {
      setEditError("Select at least one permission for the role.");
      return;
    }
    setEditBusy(true);
    setEditError(null);
    // Only send roleName on an actual rename — better-auth rejects a
    // "rename" to the role's own current name as already taken.
    const nextName = editName.trim().toLowerCase();
    const { error: updateError } = await authClient.organization.updateRole({
      roleId: editingRole.id,
      organizationId: activeOrg.id,
      data: {
        ...(nextName !== editingRole.role ? { roleName: nextName } : {}),
        permission,
      },
    });
    setEditBusy(false);
    if (updateError) {
      setEditError(updateError.message ?? "Could not save the role.");
      return;
    }
    setEditingRole(null);
    toast.add({ title: "Role updated.", type: "success" });
    void reload();
  }

  async function confirmDelete() {
    if (!deletingRole || deleteBusy || !activeOrg) return;
    setDeleteBusy(true);
    const { error: deleteError } = await authClient.organization.deleteRole({
      roleName: deletingRole.role,
      organizationId: activeOrg.id,
    });
    setDeleteBusy(false);
    if (deleteError) {
      toast.add({
        title: deleteError.message ?? "Could not delete the role.",
        type: "error",
      });
      return;
    }
    setDeletingRole(null);
    toast.add({ title: "Role deleted.", type: "success" });
    void reload();
  }

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Roles</h1>
        <p className="text-sm text-muted-foreground">
          Default and custom roles for {activeOrg.name}.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Default roles</CardTitle>
          <CardDescription>
            These exist in every organization and can&apos;t be changed.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col">
          {DEFAULT_ROLES.map(({ role, summary }, index) => (
            <div key={role} className="flex flex-col">
              <div className="flex items-center gap-3 py-2.5">
                <Badge variant="secondary" className="min-w-16 justify-center">
                  {role}
                </Badge>
                <p className="text-sm text-muted-foreground">{summary}</p>
              </div>
              {index < DEFAULT_ROLES.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle>
              Custom roles{" "}
              <span className="font-normal text-muted-foreground">
                ({dynamicRoles.length})
              </span>
            </CardTitle>
            <CardDescription>
              Created by this organization&apos;s admins.
            </CardDescription>
          </div>
          {manages && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              New
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {dynamicRoles.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShieldCheck />
                </EmptyMedia>
                <EmptyTitle>No custom roles</EmptyTitle>
                <EmptyDescription>
                  Create a role to grant specific permissions.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col divide-y">
              {dynamicRoles.map((role) => (
                <div
                  key={role.id}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <Badge>{role.role}</Badge>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    {Object.entries(role.permission).map(
                      ([resource, actions]) => (
                        <span
                          key={resource}
                          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                        >
                          {resource}: {actions.join(", ")}
                        </span>
                      )
                    )}
                  </div>
                  {manages && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit role ${role.role}`}
                        onClick={() => openEdit(role)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete role ${role.role}`}
                        onClick={() => setDeletingRole(role)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setRoleName("");
            setSelected({});
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create role</DialogTitle>
            <DialogDescription>
              Choose a name and what this role can do.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createRole}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="role-create-name">Role name</FieldLabel>
                <Input
                  id="role-create-name"
                  required
                  placeholder="e.g. support"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                />
              </Field>
              <RolePermissionFields value={selected} onChange={setSelected} />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </FieldGroup>
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Spinner /> : null}
                {busy ? "Creating…" : "Create role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingRole !== null}
        onOpenChange={(open) => {
          if (!open) setEditingRole(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit role</DialogTitle>
            <DialogDescription>
              Adjust the role&apos;s name and permissions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveRole}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="role-edit-name">Name</FieldLabel>
                <Input
                  id="role-edit-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </Field>
              <RolePermissionFields
                value={editSelected}
                onChange={setEditSelected}
              />
              {editError && (
                <p className="text-sm text-destructive">{editError}</p>
              )}
            </FieldGroup>
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingRole(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={editBusy}>
                {editBusy ? <Spinner /> : null}
                {editBusy ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletingRole !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingRole(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete role?</DialogTitle>
            <DialogDescription>
              Delete the role{" "}
              <span className="font-mono text-foreground">
                {deletingRole?.role ?? ""}
              </span>
              ? This action can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingRole(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteBusy}
            >
              {deleteBusy ? <Spinner /> : null}
              {deleteBusy ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
