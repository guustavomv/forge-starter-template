"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  authClient,
  useActiveOrganization,
  useListOrganizations,
  useSession,
} from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Visão geral" },
  { href: "/dashboard/members", label: "Membros" },
  { href: "/dashboard/roles", label: "Papéis" },
];

function OrgSwitcher() {
  const { data: organizations } = useListOrganizations();
  const { data: activeOrg } = useActiveOrganization();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!activeOrg && organizations && organizations.length > 0) {
      const first = organizations[0];
      if (first) {
        void authClient.organization.setActive({ organizationId: first.id });
      }
    }
  }, [activeOrg, organizations]);

  async function createOrg(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const { data, error } = await authClient.organization.create({
      name: name.trim(),
      slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (!error && data) {
      await authClient.organization.setActive({ organizationId: data.id });
      setName("");
      setCreating(false);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        Organizações
      </span>
      {organizations?.map((org) => (
        <button
          key={org.id}
          type="button"
          onClick={() =>
            void authClient.organization.setActive({ organizationId: org.id })
          }
          className={cn(
            "flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
            org.id === activeOrg?.id
              ? "bg-muted font-medium"
              : "text-muted-foreground"
          )}
        >
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-md text-[10px] font-semibold uppercase",
              org.id === activeOrg?.id
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground"
            )}
          >
            {org.name.slice(0, 1)}
          </span>
          <span className="truncate">{org.name}</span>
        </button>
      ))}
      {creating ? (
        <form onSubmit={createOrg} className="flex flex-col gap-1.5 px-2 pt-1">
          <Input
            autoFocus
            placeholder="Nome da organização"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-8 text-sm"
          />
          <div className="flex gap-1.5">
            <Button type="submit" size="xs" disabled={busy}>
              {busy ? "Criando…" : "Criar"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => setCreating(false)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          + Nova organização
        </button>
      )}
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login?redirect=" + encodeURIComponent(pathname));
    }
  }, [isPending, session, router, pathname]);

  if (isPending || !session) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Carregando…
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="flex w-60 shrink-0 flex-col justify-between border-r bg-sidebar p-3">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 px-2 pt-1">
            <span className="relative flex size-2">
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Chatbot
            </span>
          </div>
          <nav className="flex flex-col gap-0.5">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted",
                  pathname === item.href
                    ? "bg-muted font-medium"
                    : "text-muted-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <OrgSwitcher />
        </div>
        <div className="flex items-center justify-between gap-2 border-t px-2 pt-3">
          <span className="truncate font-mono text-xs text-muted-foreground">
            {session.user.email}
          </span>
          <Button
            size="xs"
            variant="ghost"
            onClick={async () => {
              await authClient.signOut();
              router.replace("/login");
            }}
          >
            Sair
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
