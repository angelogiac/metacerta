"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "../../lib/supabase/client";
import { permanent } from "../../lib/supabase/session";

const titles = {
  login: "Entrar",
  signup: "Criar conta",
  link: "Vincular e-mail",
  reset: "Recuperar senha",
  profile: "Meu perfil",
  password: "Definir senha",
  code: "Confirmar e-mail",
  logout: "Sair da conta",
};
type Mode = keyof typeof titles;
type Challenge = "email_change" | "signup" | "recovery";

function deliveryFailure(status?: number) {
  if (status === 429) return "Limite de envios atingido. Aguarde antes de solicitar outro código.";
  if (status && status >= 500) return "O serviço não conseguiu enviar o e-mail. Tente novamente mais tarde.";
  return "Não foi possível enviar o código. Confira o endereço e tente novamente.";
}

export default function Account() {
  const router = useRouter();
  const [navigating, navigate] = useTransition();
  const dashboard = () => navigate(() => router.replace("/dashboard"));
  const [user, identify] = useState<User | null>(null);
  const [mode, select] = useState<Mode>("login");
  const [challenge, verify] = useState<Challenge>("signup");
  const [address, remember] = useState("");
  const [notice, tell] = useState("");
  const [busy, wait] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cooldown, setCooldown] = useState(false);
  const token = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(false), 60000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const lock = useRef(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let mounted = true;
    async function load() {
      const client = createClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (!mounted) return;
      const result = data.session ? await client.auth.getUser() : null;
      if (result?.error) throw result.error;
      if (!mounted) return;
      const current = result?.data.user ?? null;
      identify(current);
      select(current?.is_anonymous ? "link" : current ? "profile" : "login");
      setLoading(false);
    }
    const timeout = setTimeout(() => { if (mounted) fail(true); }, 18000);
    load().catch(() => {
      if (mounted) fail(true);
    }).finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      mounted = false;
    };
  }, []);
  const anonymous = !!user?.is_anonymous;
  function goto(next: Mode) {
    if (next !== "code") setCooldown(false);
    select(next);
    tell("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || navigating || lock.current) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (form.has("repeat") && password !== form.get("repeat")) return tell("As senhas precisam ser iguais.");
    lock.current = true;
    wait(true);
    tell("");
    const name = String(form.get("name") ?? "").trim();
    try {
      if ((mode === "profile" || mode === "signup") && (!name || name.length > 80 || !/[\p{L}\p{N}]/u.test(name)))
        return tell("Informe seu nome, com até 80 caracteres.");
      const { auth } = createClient();
      const session = await auth.getSession();
      if (session.error || session.data.session?.user.id !== user?.id)
        return tell("A sessão mudou. Atualize a página.");
      if (mode === "logout") {
        const { error } = await auth.signOut({ scope: "local" });
        if (error) throw error;
        location.replace("/");
        return;
      }
      if (mode === "login" && !user) {
        const { data, error } = await auth.signInWithPassword({ email, password });
        if (error?.name === "AuthRetryableFetchError") throw error;
        if (error || !permanent(data.user)) return tell("Confira o e-mail, a senha e a confirmação do cadastro.");
        dashboard();
        return;
      }
      if (mode === "profile" && user && !anonymous) {
        const { error } = await auth.updateUser({ data: { full_name: name } });
        if (error) throw error;
        dashboard();
        return;
      }
      if (mode === "password" && user?.email_confirmed_at && !anonymous) {
        const { error } = await auth.updateUser({ password });
        if (error)
          return tell("Não foi possível atualizar a senha. Use uma senha diferente ou entre novamente.");
        dashboard();
        return;
      }
      if (mode === "code") {
        if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "resend") {
          if (cooldown) return;
          const result = challenge === "recovery"
            ? await auth.resetPasswordForEmail(address)
            : await auth.resend({ type: challenge, email: address });
          if (result.error) return tell(deliveryFailure(result.error.status));
          setCooldown(true);
          if (token.current) token.current.value = "";
          return tell("Confira sua caixa de entrada e use o código mais recente.");
        }
        const { data, error } = await auth.verifyOtp({
          email: address,
          type: challenge,
          token: String(form.get("token")).trim(),
        });
        if (error?.name === "AuthRetryableFetchError") throw error;
        if (error || !data.user || !data.session) {
          if (token.current) token.current.value = "";
          return tell(error?.status === 429 ? "Muitas tentativas. Aguarde antes de tentar novamente." :
            "Código inválido ou expirado. Confira a mensagem mais recente ou solicite outro código.");
        }
        if (user && data.user.id !== user.id) return tell("A sessão mudou. Confira sua conta.");
        if (challenge === "signup") {
          if (!permanent(data.user)) return tell("Não foi possível confirmar a conta. Entre novamente.");
          dashboard();
          return;
        }
        identify(data.user);
        goto("password");
        tell("Código confirmado. Defina sua nova senha.");
        return;
      }
      if (mode === "link" && anonymous) {
        const { error } = await auth.updateUser({ email });
        if (error?.status && error.status >= 429) return tell(deliveryFailure(error.status));
        if (error)
          return tell(
            "Não foi possível vincular. Se o e-mail já tiver conta, use outro. Suas metas permanecem nesta sessão.",
          );
        verify("email_change");
      } else if (mode === "signup" && !user) {
        const { data, error } = await auth.signUp({ email, password, options: { data: { full_name: name } } });
        if (error) return tell(deliveryFailure(error.status));
        if (data.session && permanent(data.user)) {
          dashboard();
          return;
        }
        verify("signup");
      } else if (mode === "reset" && !user) {
        const { error } = await auth.resetPasswordForEmail(email);
        if (error) return tell(deliveryFailure(error.status));
        verify("recovery");
      } else return tell("Atualize a página e confira a sessão.");
      remember(email);
      setCooldown(true);
      goto("code");
      tell("Use o código do e-mail mais recente. Se ele não chegar, confira o endereço e a pasta de spam.");
    } catch {
      tell("Não foi possível concluir. Confira sua conexão e aguarde antes de tentar novamente.");
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  if (failed)
    return (
      <p role="alert">
        Não foi possível verificar sua conta.{" "}
        <button className="control" onClick={() => location.reload()}>
          Tentar novamente
        </button>
      </p>
    );
  if (loading) return <p role="status">Verificando sessão…</p>;
  const submitLabels = { ...titles, profile: "Salvar nome", logout: "Confirmar saída", reset: "Enviar código", code: "Confirmar código", password: "Salvar nova senha" };
  const alternate: Mode[] = user
    ? anonymous
      ? ["link", "logout"]
      : ["profile", "password", "logout"]
    : ["login", "signup", "reset"];
  return (
    <section className="panel tools mx-auto max-w-md">
      <UserRound aria-hidden className="mb-4 size-10 rounded-xl bg-emerald-100 p-2 text-action" />
      <h1 className="text-2xl font-semibold">{mode === "code" && challenge === "recovery" ? "Confirmar código" : titles[mode]}</h1>
      {mode === "signup" && <p className="mt-2 text-sm text-muted">Depois do cadastro, confirme seu e-mail com o código que enviaremos.</p>}
      {mode === "reset" && <p className="mt-2 text-sm text-muted">Informe o e-mail da sua conta. Use o código recebido para criar uma nova senha.</p>}
      {anonymous && (
        <p className="mt-3 text-sm text-muted">
          Você usa uma sessão temporária. Confirme um e-mail ainda não cadastrado para manter suas metas. Entrar em outra
          conta exige sair desta sessão e não transfere os dados.
        </p>
      )}
      {mode === "logout" && (
        <p className="mt-4">
          {anonymous
            ? "Ao sair sem vincular um e-mail, você perderá o acesso às metas desta sessão."
            : "Deseja sair da conta neste navegador? Suas metas continuarão salvas."}
        </p>
      )}
      {mode === "profile" && <p className="mt-2 wrap-anywhere">{user?.email}</p>}
      {["signup", "password"].includes(mode) && (
        <p className="mt-2 text-sm text-muted">Use pelo menos 8 caracteres na senha.</p>
      )}
      <form method="post" key={mode} onSubmit={submit} className="mt-5">
        <fieldset disabled={busy || navigating} className="min-w-0 space-y-4">
          {["login", "signup", "link", "reset"].includes(mode) && (
            <label>
              E-mail
              <input name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {(mode === "profile" || mode === "signup") && (
            <label>
              Nome
              <input
                name="name"
                autoComplete="name"
                maxLength={80}
                required
                defaultValue={String(user?.user_metadata.full_name ?? "")}
              />
            </label>
          )}
          {mode === "code" && (
            <label>
              Código de confirmação para {address}
              <input ref={token} type="password" name="token" required inputMode="numeric" autoComplete="one-time-code" maxLength={12} />
            </label>
          )}
          {["login", "signup", "password"].includes(mode) && (
            <label>
              {mode === "password" ? "Nova senha" : "Senha"}
              <input
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "login" ? 1 : 8}
                required
              />
            </label>
          )}
          {["signup", "password"].includes(mode) && (
            <label>
              Repita a senha
              <input name="repeat" type="password" autoComplete="new-password" required />
            </label>
          )}
          <p role="status" className="text-sm text-action">
            {notice}
          </p>
          <button className="control w-full bg-brand text-white">
            {busy || navigating ? "Aguarde…" : submitLabels[mode]}
          </button>
          {mode === "code" && (
            <button name="resend" type="submit" formNoValidate disabled={cooldown}
              className="control w-full">
              {cooldown ? "Aguarde até 1 minuto para reenviar" : "Reenviar código"}
            </button>
          )}
          <div className="flex flex-wrap gap-4">
            {alternate
              .filter((m) => m !== mode)
              .map((m) => (
                <button
                  key={m}
                  type="button"
                  className="py-2 text-sm font-semibold text-action underline"
                  onClick={() => goto(m)}
                >
                  {m === "reset" ? "Esqueci minha senha" : m === "password" ? "Alterar senha" : titles[m]}
                </button>
              ))}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
