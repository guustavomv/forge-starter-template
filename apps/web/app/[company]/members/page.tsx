"use client";

import { useEffect, useState } from "react";
import { authClient, useActiveOrganization, useSession } from "@/lib/auth-client";
import { ASSIGNABLE_BUILT_IN_ROLES, canManage, fetchOrgRoles } from "@/lib/org";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Mail, MoreHorizontal, Send } from "lucide-react";
import { toast } from "@/components/ui/toast";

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
    return (
      <div className="flex max-w-4xl flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-10" />
                <Skeleton className="h-8 w-full" />
              </div>
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-10" />
                <Skeleton className="h-8 w-28" />
              </div>
              <Skeleton className="h-8 w-32" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-7 w-20" />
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
    toast.add({ title: "Convite enviado.", type: "success" });
    refetch();
  }

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Membros</h1>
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
            <form onSubmit={invite}>
              <FieldGroup>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <Field className="flex-1">
                    <FieldLabel htmlFor="invite-email">E-mail</FieldLabel>
                    <Input
                      id="invite-email"
                      type="email"
                      required
                      placeholder="pessoa@empresa.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </Field>
                  <Field className="sm:w-auto">
                    <FieldLabel htmlFor="invite-role">Papel</FieldLabel>
                    <Select
                      value={inviteRole}
                      onValueChange={(role) => setInviteRole(role ?? "")}
                    >
                      <SelectTrigger id="invite-role" className="w-fit">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {roleNames
                            .filter((r) => r !== "owner")
                            .map((role) => (
                              <SelectItem key={role} value={role}>
                                {role}
                              </SelectItem>
                            ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Button type="submit" disabled={busy}>
                    {busy ? <Spinner /> : <Send data-icon="inline-start" />}
                    {busy ? "Enviando…" : "Enviar convite"}
                  </Button>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </FieldGroup>
            </form>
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
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Membro</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeOrg.members.map((member) => {
                const isSelf = member.userId === session?.user.id;
                const isOwner = member.role.split(",").includes("owner");
                const editable = manages && !isOwner && !isSelf;
                const initial = (
                  member.user.name || member.user.email
                ).charAt(0).toUpperCase();
                return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{initial}</AvatarFallback>
                        </Avatar>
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
                      </div>
                    </TableCell>
                    <TableCell>
                      {editable ? (
                        <Select
                          value={member.role}
                          onValueChange={async (role) => {
                            const { error: roleError } =
                              await authClient.organization.updateMemberRole({
                                memberId: member.id,
                                role: role as "member",
                                organizationId: activeOrg.id,
                              });
                            if (roleError) {
                              toast.add({
                                title:
                                  roleError.message ??
                                  "Não foi possível alterar o papel.",
                                type: "error",
                              });
                              return;
                            }
                            toast.add({
                              title: "Papel do membro alterado.",
                              type: "success",
                            });
                            refetch();
                          }}
                        >
                          <SelectTrigger size="sm" className="w-fit">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {roleNames
                                .filter((r) => r !== "owner")
                                .map((role) => (
                                  <SelectItem key={role} value={role}>
                                    {role}
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant={isOwner ? "default" : "secondary"}
                          className="whitespace-nowrap"
                        >
                          {member.role}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editable && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Ações"
                              >
                                <MoreHorizontal />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={async () => {
                                  const { error: removeError } =
                                    await authClient.organization.removeMember({
                                      memberIdOrEmail: member.id,
                                      organizationId: activeOrg.id,
                                    });
                                  if (removeError) {
                                    toast.add({
                                      title:
                                        removeError.message ??
                                        "Não foi possível remover o membro.",
                                      type: "error",
                                    });
                                    return;
                                  }
                                  toast.add({
                                    title: "Membro removido.",
                                    type: "success",
                                  });
                                  refetch();
                                }}
                              >
                                Remover
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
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
        <CardContent>
          {pendingInvitations.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Mail />
                </EmptyMedia>
                <EmptyTitle>Nenhum convite pendente</EmptyTitle>
                <EmptyDescription>
                  Nenhum convite em aberto. Convide alguém acima.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col divide-y">
              {pendingInvitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <p className="truncate font-mono text-sm">
                      {invitation.email}
                    </p>
                    <Badge variant="secondary" className="shrink-0">
                      {invitation.role ?? "member"}
                    </Badge>
                  </div>
                  {manages && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="shrink-0"
                      onClick={async () => {
                        const { error: cancelError } =
                          await authClient.organization.cancelInvitation({
                            invitationId: invitation.id,
                          });
                        if (cancelError) {
                          toast.add({
                            title:
                              cancelError.message ??
                              "Não foi possível cancelar o convite.",
                            type: "error",
                          });
                          return;
                        }
                        toast.add({ title: "Convite cancelado.", type: "success" });
                        refetch();
                      }}
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
