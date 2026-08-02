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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Building2 } from "lucide-react";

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
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Building2 />
          </EmptyMedia>
          <EmptyTitle>No organization</EmptyTitle>
          <EmptyDescription>
            You&apos;re not part of any organization yet. Create one from the
            sidebar to get started, or ask a teammate for an invitation.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {activeOrg.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Overview of <span className="font-mono">{activeOrg.slug}</span>.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Your role</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              <Badge>{me?.role ?? "—"}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Members</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {activeOrg.members.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pending invitations</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {pendingInvitations.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Signed in with an email code.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-sm">{session?.user.email}</p>
        </CardContent>
      </Card>
    </div>
  );
}