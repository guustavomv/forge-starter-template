"use client";

import { useEffect, useState } from "react";
import { useActiveOrganization, useSession } from "@/lib/auth-client";
import { canManage } from "@/lib/org";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Lock, ScrollText } from "lucide-react";

// Same origin source as lib/auth-client.ts (NEXT_PUBLIC_API_URL ?? http://localhost:3333).
const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

type AuditLog = {
  id: string;
  organizationId: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  target: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default function AuditPage() {
  const { data: session } = useSession();
  const { data: activeOrg, isPending } = useActiveOrganization();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const orgId = activeOrg?.id;
  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const isOwner = canManage(me?.role);

  useEffect(() => {
    if (!orgId || !isOwner) return;
    let cancelled = false;
    setLogsLoading(true);
    setError(null);
    fetch(
      `${API_ORIGIN}/audit-logs?organizationId=${encodeURIComponent(orgId)}`,
      { credentials: "include" }
    )
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            body && typeof body === "object" && "error" in body
              ? String((body as { error: unknown }).error)
              : `Não foi possível carregar a auditoria (${response.status}).`;
          throw new Error(message);
        }
        const data =
          body && typeof body === "object" && "logs" in body
            ? (body as { logs: AuditLog[] }).logs
            : [];
        return data;
      })
      .then((data) => {
        if (!cancelled) setLogs(data);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setLogsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orgId, isOwner]);

  const loading = isPending || logsLoading;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Auditoria</h1>
        <p className="text-sm text-muted-foreground">
          Registro global de ações da organização.
        </p>
      </header>

      {loading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="flex flex-col">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-6 border-b px-2 py-3 last:border-b-0"
                >
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-28" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : !isOwner ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Lock />
            </EmptyMedia>
            <EmptyTitle>Acesso restrito</EmptyTitle>
            <EmptyDescription>
              Somente o owner da organização pode ver a auditoria.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : error ? (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar a auditoria</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : logs.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScrollText />
            </EmptyMedia>
            <EmptyTitle>Nenhum evento ainda</EmptyTitle>
            <EmptyDescription>
              As ações da organização aparecerão aqui conforme acontecerem.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Eventos recentes</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Autor</TableHead>
                  <TableHead>Alvo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow
                    key={log.id}
                    title={
                      log.metadata ? JSON.stringify(log.metadata) : undefined
                    }
                  >
                    <TableCell>
                      <span className="font-mono text-xs">
                        {dateFormatter.format(new Date(log.createdAt))}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{log.action}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">
                        {log.actorEmail ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">
                        {log.target ?? "—"}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
