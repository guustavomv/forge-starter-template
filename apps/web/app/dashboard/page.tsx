"use client";

import { useActiveOrganization, useSession } from "@/lib/auth-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { data: session } = useSession();
  const { data: activeOrg, isPending } = useActiveOrganization();

  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const pendingInvitations =
    activeOrg?.invitations.filter((inv) => inv.status === "pending") ?? [];

  if (isPending) {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <CardHeader className="gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-14" />
              </CardHeader>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader className="gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-5 w-64" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!activeOrg) {
    return (
      <div className="max-w-md">
        <div className="rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm leading-relaxed">
          Você ainda não participa de nenhuma organização. Crie uma na barra
          lateral para começar, ou peça um convite a alguém do seu time.
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold tracking-tight">
          {activeOrg.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Visão geral de <span className="font-mono">{activeOrg.slug}</span>.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Seu papel</CardDescription>
            <CardTitle className="text-base">
              <Badge>{me?.role ?? "—"}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Membros</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {activeOrg.members.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Convites pendentes</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {pendingInvitations.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Conta</CardTitle>
          <CardDescription>Sessão autenticada via código por e-mail.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-sm">{session?.user.email}</p>
        </CardContent>
      </Card>
    </div>
  );
}
