"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  authClient,
  useActiveOrganization,
  useListOrganizations,
  useSession,
} from "@/lib/auth-client";
import { canManage } from "@/lib/org";
import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChevronsUpDown, LayoutDashboard, LogOut, Plus, ScrollText, ShieldCheck, Users } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const NAV = [
  { path: "", label: "Visão geral", icon: LayoutDashboard },
  { path: "/members", label: "Membros", icon: Users },
  { path: "/roles", label: "Papéis", icon: ShieldCheck },
];

function OrgSwitcher({ company }: { company: string }) {
  const router = useRouter();
  const { data: organizations } = useListOrganizations();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (error || !data) {
      setBusy(false);
      toast.add({
        title: error?.message ?? "Não foi possível criar a organização.",
        type: "error",
      });
      return;
    }
    await authClient.organization.setActive({ organizationId: data.id });
    setName("");
    setCreating(false);
    toast.add({ title: "Organização criada.", type: "success" });
    setBusy(false);
    router.push(`/${data.slug}`);
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Organizações</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {organizations?.map((org) => (
            <SidebarMenuItem key={org.id}>
              <SidebarMenuButton
                isActive={org.slug === company}
                onClick={() => router.push(`/${org.slug}`)}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold uppercase",
                    org.slug === company
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground"
                  )}
                >
                  {org.name.slice(0, 1)}
                </span>
                <span className="truncate">{org.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        {creating ? (
          <form onSubmit={createOrg} className="flex flex-col gap-2 p-1 pt-1">
            <Field>
              <FieldLabel htmlFor="org-name" className="sr-only">
                Nome da organização
              </FieldLabel>
              <Input
                id="org-name"
                autoFocus
                placeholder="Nome da organização"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <div className="flex gap-1.5">
              <Button type="submit" size="sm" disabled={busy}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? "Criando…" : "Criar"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setCreating(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => setCreating(true)}>
                <Plus />
                <span>Nova organização</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AppSidebar({
  company,
  email,
  onSignOut,
}: {
  company: string;
  email: string;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { data: activeOrg } = useActiveOrganization();
  const me = activeOrg?.members.find(
    (member) => member.userId === session?.user.id
  );
  const isOwner = canManage(me?.role);

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href={`/${company}`} />}>
              <Logo />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Plataforma</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    isActive={pathname === `/${company}${item.path}`}
                    render={<Link href={`/${company}${item.path}`} />}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {isOwner && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname === `/${company}/audit`}
                    render={<Link href={`/${company}/audit`} />}
                  >
                    <ScrollText />
                    <span>Auditoria</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <OrgSwitcher company={company} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  >
                    <Avatar size="sm">
                      <AvatarFallback>
                        {email.slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate font-mono text-xs text-muted-foreground">
                      {email}
                    </span>
                    <ChevronsUpDown className="ml-auto" />
                  </SidebarMenuButton>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem variant="destructive" onClick={onSignOut}>
                    <LogOut />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}