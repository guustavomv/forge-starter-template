"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient, useListOrganizations, useSession } from "@/lib/auth-client";
import { Building2 } from "lucide-react";
import { toast } from "@/components/ui/toast";

/**
 * Entry point: resolves which company the user lands on. Every authenticated
 * page lives under /{company}, so the slug has to be known before routing.
 */
export default function Home() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { data: organizations, isPending: orgsPending } =
    useListOrganizations();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
      return;
    }
    if (!session || orgsPending || !organizations) return;
    const first = organizations[0];
    if (first) router.replace(`/${first.slug}`);
  }, [isPending, session, orgsPending, organizations, router]);

  async function createFirstOrg(event: React.FormEvent) {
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
    toast.add({ title: "Organização criada.", type: "success" });
    router.replace(`/${data.slug}`);
  }

  const hasOrgs = (organizations?.length ?? 0) > 0;

  if (isPending || !session || orgsPending || hasOrgs) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <Logo />
        <Empty className="w-full">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 />
            </EmptyMedia>
            <EmptyTitle>Nenhuma organização</EmptyTitle>
            <EmptyDescription>
              Crie a sua primeira organização para começar, ou peça um convite a
              alguém do seu time.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <form
              onSubmit={createFirstOrg}
              className="flex w-full flex-col gap-3"
            >
              <Field>
                <FieldLabel htmlFor="first-org-name">
                  Nome da organização
                </FieldLabel>
                <Input
                  id="first-org-name"
                  autoFocus
                  placeholder="ex.: Acme Inc"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Button type="submit" disabled={busy}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? "Criando…" : "Criar organização"}
              </Button>
            </form>
          </EmptyContent>
        </Empty>
      </div>
    </main>
  );
}
