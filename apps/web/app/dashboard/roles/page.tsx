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
import { ShieldCheck, Trash2 } from "lucide-react";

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
        Selecione ou crie uma organização para gerenciar papéis.
      </p>
    );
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
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Papéis</h1>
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
        <CardContent>
          {dynamicRoles.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShieldCheck />
                </EmptyMedia>
                <EmptyTitle>Nenhum papel personalizado</EmptyTitle>
                <EmptyDescription>
                  Crie um papel abaixo para conceder permissões específicas.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col divide-y">
              {dynamicRoles.map((role) => (
                <div
                  key={role.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <Badge>{role.role}</Badge>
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
            </div>
          )}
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
            <form onSubmit={createRole}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="role-name">Nome do papel</FieldLabel>
                  <Input
                    id="role-name"
                    required
                    className="max-w-xs"
                    placeholder="ex.: suporte"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                  />
                </Field>
                {Object.entries(GRANTABLE).map(([resource, actions]) => (
                  <FieldSet key={resource} className="gap-2">
                    <FieldLegend className="font-mono text-xs! text-muted-foreground">
                      {resource}
                    </FieldLegend>
                    <ToggleGroup
                      multiple
                      value={selected[resource] ?? []}
                      onValueChange={(values) =>
                        setSelected((prev) => ({
                          ...prev,
                          [resource]: values,
                        }))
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
                <Button type="submit" disabled={busy}>
                  {busy ? <Spinner /> : null}
                  {busy ? "Criando…" : "Criar papel"}
                </Button>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
