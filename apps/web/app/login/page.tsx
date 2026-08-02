"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Step = "email" | "otp" | "done";

function BotBubble({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div className="flex justify-start motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <div
        className={cn(
          "max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed",
          tone === "error"
            ? "bg-destructive/10 text-destructive"
            : "bg-muted text-foreground"
        )}
      >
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
  const otpRef = useRef<HTMLInputElement>(null);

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
    setTimeout(() => otpRef.current?.focus(), 50);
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
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <header className="mb-6 flex items-center gap-2.5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
          <h1 className="text-base font-semibold tracking-tight">Chatbot</h1>
          <span className="text-xs text-muted-foreground">online</span>
        </header>

        <div className="flex flex-col gap-3">
          <BotBubble>
            Oi! Para entrar, me diga seu e-mail. Eu mando um código de acesso.
          </BotBubble>

          {step === "email" ? (
            <form onSubmit={sendOtp} className="flex justify-end gap-2">
              <Input
                type="email"
                required
                autoFocus
                placeholder="voce@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="max-w-[70%] rounded-2xl rounded-br-sm"
                aria-label="Seu e-mail"
              />
              <Button
                type="submit"
                size="lg"
                disabled={busy}
                className="rounded-2xl"
              >
                {busy ? "Enviando…" : "Enviar"}
              </Button>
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
            <form onSubmit={verifyOtp} className="flex justify-end gap-2">
              <Input
                ref={otpRef}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="max-w-[50%] rounded-2xl rounded-br-sm text-center font-mono text-base tracking-[0.4em]"
                aria-label="Código de 6 dígitos"
              />
              <Button
                type="submit"
                size="lg"
                disabled={busy || otp.length < 6}
                className="rounded-2xl"
              >
                {busy ? "Verificando…" : "Entrar"}
              </Button>
            </form>
          )}

          {step === "done" && <BotBubble>Tudo certo! Entrando…</BotBubble>}

          {error && <BotBubble tone="error">{error}</BotBubble>}

          {step === "otp" && (
            <div className="mt-1 flex justify-end gap-4 text-xs text-muted-foreground">
              <button
                type="button"
                className="hover:text-foreground"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError(null);
                }}
              >
                Trocar e-mail
              </button>
              <button
                type="button"
                className="hover:text-foreground"
                onClick={() => void sendOtp()}
              >
                Reenviar código
              </button>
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
