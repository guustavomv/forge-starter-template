"use client";

import { use, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import {
  authClient,
  useActiveOrganization,
  useListOrganizations,
  useSession,
} from "@/lib/auth-client";
import { toast } from "@/components/ui/toast";

const PAGE_TITLES: Record<string, string> = {
  "": "Visão geral",
  members: "Membros",
  roles: "Papéis",
  audit: "Auditoria",
};

export default function CompanyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ company: string }>;
}) {
  const { company } = use(params);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const { data: organizations, isPending: orgsPending } =
    useListOrganizations();
  const { data: activeOrg } = useActiveOrganization();

  const org = organizations?.find((item) => item.slug === company);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login?redirect=" + encodeURIComponent(pathname));
    }
  }, [isPending, session, router, pathname]);

  // The slug in the URL is the source of truth: keep the active organization
  // in sync with it, and bounce to the root resolver when it matches none.
  const syncing = useRef<string | null>(null);
  useEffect(() => {
    if (!session || orgsPending || !organizations) return;
    if (!org) {
      router.replace("/");
      return;
    }
    if (activeOrg?.id === org.id || syncing.current === org.id) return;
    syncing.current = org.id;
    void authClient.organization
      .setActive({ organizationId: org.id })
      .then(({ error }) => {
        syncing.current = null;
        if (error) {
          toast.add({
            title: "Não foi possível abrir essa organização.",
            type: "error",
          });
          router.replace("/");
        }
      });
  }, [session, orgsPending, organizations, org, activeOrg, router]);

  // Children read the active organization, so hold them until it matches the
  // slug — otherwise the previous org's data renders under the new URL.
  if (isPending || !session || orgsPending || !org || activeOrg?.id !== org.id) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  const handleSignOut = async () => {
    await authClient.signOut();
    router.replace("/login");
  };

  const page = pathname.split("/").slice(2).join("/");

  return (
    <SidebarProvider>
      <AppSidebar
        company={company}
        email={session.user.email}
        onSignOut={handleSignOut}
      />
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm font-medium">
            {PAGE_TITLES[page] ?? "Visão geral"}
          </span>
        </header>
        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
