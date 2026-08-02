"use client";

import { useCallback, useEffect, useState } from "react";
import { authClient, useActiveOrganization, useSession } from "@/lib/auth-client";
import { canManage, fetchOrgRoles, type OrgRole } from "@/lib/org";
import { statements } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Trash2 } from "lucide-react";

const DEFAULT_ROLES: { role: string; summary: string }[] = [
  { role: "owner", summary: "Pertence a quem criou a organização. Controle total." },
  { role: "billing", summary: "Acesso ao gerenciamento de pagamento." },
];

// Resources an org admin can grant when creating a role at runtime.
const GRANTABLE: Record<string, readonly string[]> = {
  chatbot: statements.chatbot,
  billing: statements.billing,
  member: statements.member,
  invitation: statements.invitation,
};

export default function RolesPage() {
  const { data: session } = useSession();
  const { data: activeOrg, isPending } = useActiveOrganization();
  const [dynamicRoles, setDynamicRoles] = useState<OrgRole[]>([]);
  const [roleName, setRoleName] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      <div className="flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-4 w-48" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!activeOrg) {
    return (
      <p className="text-sm text-muted-foreground">
        Selecione ou crie uma organização para gerenciar papéis.
      </p>
    );
  }

  function toggle(resource: string, action: string) {
    setSelected((prev) => {
      const actions = prev[resource] ?? [];
      const next = actions.includes(action)
        ? actions.filter((a) => a !== action)
        : [...actions, action];
      return { ...prev, [resource]: next };
    });
  }

  async function createRole(event: React.FormEvent) {
    event.preventDefault();
    if (!roleName.trim() || busy || !activeOrg) return;
    const permission = Object.fromEntries(
      Object.entries(selected).filter(([, actions]) => actions.length > 0)
    );
    if (Object.keys(permission).length === 0) {
      setError("Selecione ao menos uma permissão para o papel.");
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
      setError(createError.message ?? "Não foi possível criar o papel.");
      return;
    }
    setRoleName("");
    setSelected({});
    void reload();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Papéis</h1>
        <p className="text-sm text-muted-foreground">
          Papéis padrão e papéis personalizados de {activeOrg.name}.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Papéis padrão</CardTitle>
          <CardDescription>
            Existem em toda organização e não podem ser alterados.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col">
          {DEFAULT_ROLES.map(({ role, summary }, index) => (
            <div key={role} className="flex flex-col">
              <div className="flex items-center gap-3 py-2.5">
                <Badge variant="secondary" className="w-16 justify-center">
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
        <CardHeader>
          <CardTitle>
            Papéis personalizados{" "}
            <span className="font-normal text-muted-foreground">
              ({dynamicRoles.length})
            </span>
          </CardTitle>
          <CardDescription>
            Criados pelos administradores desta organização.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {dynamicRoles.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum papel personalizado ainda.
            </p>
          )}
          {dynamicRoles.map((role) => (
            <div
              key={role.id}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <Badge>{role.role}</Badge>
                {Object.entries(role.permission).map(([resource, actions]) => (
                  <span
                    key={resource}
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                  >
                    {resource}: {actions.join(", ")}
                  </span>
                ))}
              </div>
              {manages && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Excluir papel"
                  className="shrink-0"
                  onClick={async () => {
                    await authClient.organization.deleteRole({
                      roleName: role.role,
                      organizationId: activeOrg.id,
                    });
                    void reload();
                  }}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {manages && (
        <Card>
          <CardHeader>
            <CardTitle>Criar papel</CardTitle>
            <CardDescription>
              Escolha um nome e o que esse papel pode fazer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createRole} className="flex flex-col gap-4">
              <div className="flex max-w-xs flex-col gap-1.5">
                <Label htmlFor="role-name">Nome do papel</Label>
                <Input
                  id="role-name"
                  required
                  placeholder="ex.: suporte"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-3">
                {Object.entries(GRANTABLE).map(([resource, actions]) => (
                  <fieldset key={resource} className="flex flex-col gap-1.5">
                    <legend className="font-mono text-xs text-muted-foreground">
                      {resource}
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {actions.map((action) => {
                        const active = (selected[resource] ?? []).includes(action);
                        return (
                          <button
                            key={action}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggle(resource, action)}
                            className={
                              active
                                ? "rounded-lg bg-primary px-2.5 py-1 font-mono text-xs text-primary-foreground"
                                : "rounded-lg border border-input px-2.5 py-1 font-mono text-xs text-muted-foreground hover:bg-muted"
                            }
                          >
                            {action}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
              <div>
                <Button type="submit" disabled={busy}>
                  {busy ? "Criando…" : "Criar papel"}
                </Button>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
