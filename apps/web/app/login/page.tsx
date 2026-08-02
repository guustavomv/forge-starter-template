"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";

type Step = "email" | "otp" | "done";

function maskEmail(email: string) {
  const at = email.indexOf("@");
  if (at <= 2) return email;
  const local = email.slice(0, at);
  const domain = email.slice(at);
  return local.slice(0, 2) + "•".repeat(Math.max(local.length - 2, 1)) + domain;
}

function BotAvatar() {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
      <LogoMark className="size-3.5" />
    </span>
  );
}

function BotBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end justify-start gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <BotAvatar />
      <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5 text-sm leading-relaxed text-foreground">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
        {children}
      </div>
    </div>
  );
}

function LoginThread() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // "/" resolves the company slug and forwards to /{company}.
  const redirect = searchParams.get("redirect") ?? "/";

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendOtp(event?: React.FormEvent) {
    event?.preventDefault();
    if (!email || busy) return;
    setBusy(true);
    setError(null);
    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    setBusy(false);
    if (sendError) {
      setError(sendError.message ?? "Não consegui enviar o código. Tente de novo.");
      return;
    }
    toast.add({ title: "Código enviado para o seu e-mail.", type: "success" });
    setStep("otp");
  }

  async function verifyOtp(event: React.FormEvent) {
    event.preventDefault();
    if (otp.length < 6 || busy) return;
    setBusy(true);
    setError(null);
    const { error: signInError } = await authClient.signIn.emailOtp({
      email,
      otp,
    });
    setBusy(false);
    if (signInError) {
      setOtp("");
      setError("Esse código não confere ou expirou. Confira o e-mail e tente de novo.");
      return;
    }
    setStep("done");
    router.replace(redirect);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <LogoMark className="size-6" />
              <CardTitle className="text-lg font-semibold tracking-tight">
                Entrar no Chatbot
              </CardTitle>
            </div>
            <CardDescription>
              Acesse sua conta com um código de uso único.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <BotBubble>
              Oi! Para entrar, me diga seu e-mail. Eu mando um código de acesso.
            </BotBubble>

            {step === "email" ? (
              <form onSubmit={sendOtp} className="flex flex-col gap-2">
                <Field>
                  <FieldLabel htmlFor="login-email" className="sr-only">
                    Seu e-mail
                  </FieldLabel>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    autoFocus
                    placeholder="voce@empresa.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={busy}
                >
                  {busy && <Spinner data-icon="inline-start" />}
                  {busy ? "Enviando…" : "Enviar"}
                </Button>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </form>
            ) : (
              <UserBubble>
                <span className="font-mono">{email}</span>
              </UserBubble>
            )}

            {step !== "email" && (
              <BotBubble>
                Enviei um código de 6 dígitos para o seu e-mail. Ele expira em 5
                minutos.
              </BotBubble>
            )}

            {step === "otp" && (
              <form
                onSubmit={verifyOtp}
                className="flex flex-col items-center gap-2.5"
              >
                <InputOTP
                  maxLength={6}
                  autoFocus
                  inputMode="numeric"
                  value={otp}
                  onChange={(value) => setOtp(value.replace(/\D/g, ""))}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
                <p className="text-xs text-muted-foreground">
                  Código enviado para{" "}
                  <span className="font-mono">{maskEmail(email)}</span>
                </p>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={busy || otp.length < 6}
                >
                  {busy && <Spinner data-icon="inline-start" />}
                  {busy ? "Verificando…" : "Entrar"}
                </Button>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStep("email");
                      setOtp("");
                      setError(null);
                    }}
                  >
                    Trocar e-mail
                  </Button>
                  <span aria-hidden className="size-1 rounded-full bg-border" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void sendOtp()}
                  >
                    Reenviar código
                  </Button>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </form>
            )}

            {step === "done" && <BotBubble>Tudo certo! Entrando…</BotBubble>}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Enviamos um código de uso único para o seu e-mail. Nada de senhas.
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginThread />
    </Suspense>
  );
}
