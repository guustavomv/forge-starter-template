"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useActiveOrganization, useSession } from "@/lib/auth-client";
import { canManage } from "@/lib/org";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Lock, ScrollText } from "lucide-react";

// Same origin source as lib/auth-client.ts (NEXT_PUBLIC_API_URL ?? http://localhost:3333).
const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

const PER_PAGE = 20;

// Mirrors AUDITED_PATHS in apps/api/src/lib/audit.ts so the filter offers
// every action the api can produce.
const ACTION_OPTIONS = [
  "auth.sign-in",
  "org.create",
  "org.delete",
  "org.invite-member",
  "org.accept-invitation",
  "org.cancel-invitation",
  "org.update-member-role",
  "org.remove-member",
  "role.create",
  "role.update",
  "role.delete",
];
const ALL_ACTIONS = "__all__";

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

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const n = Number.parseInt(raw, 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

function AuditPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = parsePage(searchParams.get("page"));
  const actionFilter = searchParams.get("action") ?? "";
  const actorFilter = searchParams.get("actor") ?? "";

  const { data: session } = useSession();
  const { data: activeOrg, isPending } = useActiveOrganization();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [logsLoading, setLogsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actorInput, setActorInput] = useState(actorFilter);

  const orgId = activeOrg?.id;
  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const isOwner = canManage(me?.role);

  // Filter + page state lives in the URL; changing it (or navigating back)
  // replaces the query string so the view is shareable and survives reloads.
  const replaceParams = useCallback(
    (
      updates: Record<string, string | null>,
      options: { resetPage?: boolean } = {}
    ) => {
      const params = new URLSearchParams(searchParams.toString());
      if (options.resetPage) params.delete("page");
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [router, pathname, searchParams]
  );

  // Keep the local input in sync when the URL's actor param changes
  // (browser back/forward, shared links).
  useEffect(() => {
    setActorInput(actorFilter);
  }, [actorFilter]);

  // Debounced actor search: type, pause, then commit to the URL (page reset).
  useEffect(() => {
    if (actorInput === actorFilter) return;
    const timeout = window.setTimeout(() => {
      replaceParams({ actor: actorInput }, { resetPage: true });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [actorInput, actorFilter, replaceParams]);

  useEffect(() => {
    if (!orgId || !isOwner) return;
    let cancelled = false;
    setLogsLoading(true);
    setError(null);
    const params = new URLSearchParams({ organizationId: orgId });
    if (actionFilter) params.set("action", actionFilter);
    if (actorFilter) params.set("actor", actorFilter);
    params.set("page", String(page));
    params.set("perPage", String(PER_PAGE));
    fetch(`${API_ORIGIN}/audit-logs?${params.toString()}`, {
      credentials: "include",
    })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            body && typeof body === "object" && "error" in body
              ? String((body as { error: unknown }).error)
              : `Não foi possível carregar a auditoria (${response.status}).`;
          throw new Error(message);
        }
        return body && typeof body === "object" && "logs" in body
          ? (body as { logs: AuditLog[]; total?: number })
          : { logs: [] as AuditLog[], total: 0 };
      })
      .then((data) => {
        if (!cancelled) {
          setLogs(data.logs);
          setTotal(data.total ?? 0);
        }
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
  }, [orgId, isOwner, page, actionFilter, actorFilter]);

  // logsLoading only counts once the fetch will actually run; a non-owner
  // never fetches, so the lock state must win over the skeleton.
  const loading = isPending || (logsLoading && isOwner);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const hasActiveFilters = Boolean(actionFilter || actorFilter);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Auditoria</h1>
        <p className="text-sm text-muted-foreground">
          Registro global de ações da organização.
        </p>
      </header>

      {isOwner && !isPending && (
        <div className="flex flex-wrap items-end gap-3">
          <Field>
            <FieldLabel htmlFor="audit-action">Ação</FieldLabel>
            <Select
              value={actionFilter ? actionFilter : null}
              onValueChange={(value) =>
                replaceParams(
                  { action: value === ALL_ACTIONS ? "" : (value ?? "") },
                  { resetPage: true }
                )
              }
            >
              <SelectTrigger id="audit-action" className="w-fit">
                <SelectValue placeholder="Todas as ações" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL_ACTIONS}>Todas as ações</SelectItem>
                  {ACTION_OPTIONS.map((action) => (
                    <SelectItem key={action} value={action}>
                      <span className="font-mono">{action}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="audit-actor">Autor</FieldLabel>
            <Input
              id="audit-actor"
              className="w-64"
              placeholder="Buscar por e-mail do autor…"
              value={actorInput}
              onChange={(e) => setActorInput(e.target.value)}
            />
          </Field>
        </div>
      )}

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
            <EmptyTitle>
              {hasActiveFilters ? "Nenhum evento encontrado" : "Nenhum evento ainda"}
            </EmptyTitle>
            <EmptyDescription>
              {hasActiveFilters
                ? "Tente ajustar os filtros ou mudar de página."
                : "As ações da organização aparecerão aqui conforme acontecerem."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Eventos recentes{" "}
              <span className="font-normal text-muted-foreground">
                ({total})
              </span>
            </CardTitle>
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
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() =>
                  replaceParams({ page: String(page - 1) })
                }
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {page} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() =>
                  replaceParams({ page: String(page + 1) })
                }
              >
                Próxima
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function AuditPage() {
  return (
    <Suspense>
      <AuditPageContent />
    </Suspense>
  );
}
