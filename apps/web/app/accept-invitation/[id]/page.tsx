"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { CircleAlert } from "lucide-react";
import { toast } from "@/components/ui/toast";

type InvitationDetails = {
  id: string;
  email: string;
  role: string;
  status: string;
  organizationName: string;
  inviterEmail: string;
};

export default function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (sessionPending) return;
    if (!session) {
      router.replace(
        "/login?redirect=" + encodeURIComponent(`/accept-invitation/${id}`)
      );
      return;
    }
    void authClient.organization
      .getInvitation({ query: { id } })
      .then(({ data, error: getError }) => {
        if (getError || !data) {
          setError(
            "Convite não encontrado ou expirado. Peça um novo convite a quem convidou você."
          );
          return;
        }
        setInvitation(data as unknown as InvitationDetails);
      });
  }, [id, session, sessionPending, router]);

  async function accept() {
    setBusy(true);
    setError(null);
    const { data, error: acceptError } =
      await authClient.organization.acceptInvitation({ invitationId: id });
    setBusy(false);
    if (acceptError) {
      setError(acceptError.message ?? "Não foi possível aceitar o convite.");
      return;
    }
    if (data?.invitation.organizationId) {
      await authClient.organization.setActive({
        organizationId: data.invitation.organizationId,
      });
    }
    toast.add({ title: "Convite aceito.", type: "success" });
    router.replace("/");
  }

  async function reject() {
    setBusy(true);
    await authClient.organization.rejectInvitation({ invitationId: id });
    setBusy(false);
    router.replace("/");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <Logo />
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-lg font-semibold tracking-tight">
              Convite para organização
            </CardTitle>
            <CardDescription>
              Você foi convidado a participar do Chatbot.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!invitation && !error && (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Spinner />
                Carregando convite…
              </div>
            )}
            {invitation && (
              <>
                <p className="text-lg font-semibold tracking-tight">
                  {invitation.organizationName}
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Papel:</span>
                  <Badge>{invitation.role}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Convidado por{" "}
                  <span className="font-mono">{invitation.inviterEmail}</span>
                </p>
                <div className="flex gap-2">
                  <Button onClick={accept} disabled={busy}>
                    {busy && <Spinner data-icon="inline-start" />}
                    {busy ? "Aceitando…" : "Aceitar convite"}
                  </Button>
                  <Button variant="ghost" onClick={reject} disabled={busy}>
                    Recusar
                  </Button>
                </div>
              </>
            )}
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>
                  {invitation
                    ? "Não foi possível aceitar o convite"
                    : "Convite indisponível"}
                </AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
