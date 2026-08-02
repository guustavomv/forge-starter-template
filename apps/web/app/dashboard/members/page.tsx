"use client";

import { useEffect, useState } from "react";
import { authClient, useActiveOrganization, useSession } from "@/lib/auth-client";
import { ASSIGNABLE_BUILT_IN_ROLES, canManage, fetchOrgRoles } from "@/lib/org";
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

function RoleSelect({
  value,
  onChange,
  roleNames,
  disabled,
  id,
}: {
  value: string;
  onChange: (role: string) => void;
  roleNames: string[];
  disabled?: boolean;
  id?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
    >
      {roleNames.map((role) => (
        <option key={role} value={role}>
          {role}
        </option>
      ))}
    </select>
  );
}

export default function MembersPage() {
  const { data: session } = useSession();
  const { data: activeOrg, isPending, refetch } = useActiveOrganization();
  const [roleNames, setRoleNames] = useState<string[]>([
    ...ASSIGNABLE_BUILT_IN_ROLES,
  ]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("billing");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const manages = canManage(me?.role);
  const pendingInvitations =
    activeOrg?.invitations.filter((inv) => inv.status === "pending") ?? [];

  useEffect(() => {
    if (!activeOrg) return;
    void fetchOrgRoles(activeOrg.id).then((roles) =>
      setRoleNames([...ASSIGNABLE_BUILT_IN_ROLES, ...roles.map((r) => r.role)])
    );
  }, [activeOrg]);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Carregando…</p>;
  }
  if (!activeOrg) {
    return (
      <p className="text-sm text-muted-foreground">
        Selecione ou crie uma organização para gerenciar membros.
      </p>
    );
  }

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    if (!inviteEmail || busy || !activeOrg) return;
    setBusy(true);
    setError(null);
    const { error: inviteError } = await authClient.organization.inviteMember({
      email: inviteEmail,
      role: inviteRole as "member",
      organizationId: activeOrg.id,
    });
    setBusy(false);
    if (inviteError) {
      setError(inviteError.message ?? "Não foi possível enviar o convite.");
      return;
    }
    setInviteEmail("");
    refetch();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold tracking-tight">Membros</h1>
        <p className="text-sm text-muted-foreground">
          Quem faz parte de {activeOrg.name} e convites em aberto.
        </p>
      </header>

      {manages && (
        <Card>
          <CardHeader>
            <CardTitle>Convidar para a organização</CardTitle>
            <CardDescription>
              O convite chega por e-mail com um link para aceitar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={invite} className="flex flex-wrap items-end gap-3">
              <div className="flex min-w-56 flex-1 flex-col gap-1.5">
                <Label htmlFor="invite-email">E-mail</Label>
                <Input
                  id="invite-email"
                  type="email"
                  required
                  placeholder="pessoa@empresa.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-role">Papel</Label>
                <RoleSelect
                  id="invite-role"
                  value={inviteRole}
                  onChange={setInviteRole}
                  roleNames={roleNames.filter((r) => r !== "owner")}
                />
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? "Enviando…" : "Enviar convite"}
              </Button>
            </form>
            {error && (
              <p className="mt-2 text-sm text-destructive">{error}</p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            Membros{" "}
            <span className="font-normal text-muted-foreground">
              ({activeOrg.members.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {activeOrg.members.map((member) => {
            const isSelf = member.userId === session?.user.id;
            const isOwner = member.role.split(",").includes("owner");
            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">
                    {member.user.name || member.user.email}
                    {isSelf && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        (você)
                      </span>
                    )}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {member.user.email}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {manages && !isOwner && !isSelf ? (
                    <>
                      <RoleSelect
                        value={member.role}
                        roleNames={roleNames.filter((r) => r !== "owner")}
                        onChange={async (role) => {
                          await authClient.organization.updateMemberRole({
                            memberId: member.id,
                            role: role as "member",
                            organizationId: activeOrg.id,
                          });
                          refetch();
                        }}
                      />
                      <Button
                        size="xs"
                        variant="destructive"
                        onClick={async () => {
                          await authClient.organization.removeMember({
                            memberIdOrEmail: member.id,
                            organizationId: activeOrg.id,
                          });
                          refetch();
                        }}
                      >
                        Remover
                      </Button>
                    </>
                  ) : (
                    <Badge variant={isOwner ? "default" : "secondary"}>
                      {member.role}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Convites pendentes{" "}
            <span className="font-normal text-muted-foreground">
              ({pendingInvitations.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {pendingInvitations.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum convite em aberto. Convide alguém acima.
            </p>
          )}
          {pendingInvitations.map((invitation) => (
            <div
              key={invitation.id}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-sm">{invitation.email}</p>
                <p className="text-xs text-muted-foreground">
                  papel: {invitation.role ?? "member"}
                </p>
              </div>
              {manages && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    await authClient.organization.cancelInvitation({
                      invitationId: invitation.id,
                    });
                    refetch();
                  }}
                >
                  Cancelar
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
