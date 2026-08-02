"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";

type Step = "email" | "otp" | "done";

function BotBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-start motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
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
  const redirect = searchParams.get("redirect") ?? "/dashboard";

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
        <header className="flex items-center gap-2.5">
          <LogoMark className="size-6" />
          <h1 className="text-base font-semibold tracking-tight">Chatbot</h1>
          <span className="text-xs text-muted-foreground">online</span>
        </header>

        <div className="flex flex-col gap-4">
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
              <div className="flex justify-end">
                <Button type="submit" size="lg" disabled={busy}>
                  {busy && <Spinner data-icon="inline-start" />}
                  {busy ? "Enviando…" : "Enviar"}
                </Button>
              </div>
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
            <form onSubmit={verifyOtp} className="flex flex-col items-end gap-2">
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
              <Button type="submit" size="lg" disabled={busy || otp.length < 6}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? "Verificando…" : "Entrar"}
              </Button>
            </form>
          )}

          {step === "done" && <BotBubble>Tudo certo! Entrando…</BotBubble>}

          {error && <p className="text-sm text-destructive">{error}</p>}

          {step === "otp" && (
            <div className="flex justify-end gap-2">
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
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void sendOtp()}
              >
                Reenviar código
              </Button>
            </div>
          )}
        </div>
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
