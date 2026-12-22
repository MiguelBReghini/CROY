import { useState, type FormEvent } from "react";
import type { AuthenticatedUser } from "./api";

type AuthMode = "login" | "register";

interface AuthPanelProps {
  onAuthenticated: (user: AuthenticatedUser) => Promise<void>;
  serverError?: string;
}

interface AuthResponse {
  user?: { email?: unknown };
  error?: unknown;
}

export default function AuthPanel({ onAuthenticated, serverError = "" }: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, inviteCode }),
      });

      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("A API não respondeu em JSON. Para testar localmente, use `npx vercel dev`.");
      }

      const body = await response.json() as AuthResponse;
      if (!response.ok) {
        throw new Error(typeof body.error === "string" ? body.error : "Não foi possível autenticar.");
      }
      if (typeof body.user?.email !== "string") {
        throw new Error("A API retornou uma resposta de autenticação inválida.");
      }

      await onAuthenticated({ email: body.user.email });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível autenticar.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-panel" aria-labelledby="auth-title">
      <p className="section-kicker">CONTA DO AGENTE</p>
      <h1 id="auth-title">{mode === "login" ? "Entrar no RPG Atlas" : "Criar conta"}</h1>
      <p className="auth-description">
        Suas fichas ficam vinculadas à sua conta e são guardadas no banco de dados do projeto.
      </p>
      {serverError && <p className="form-error" role="alert">{serverError}</p>}
      <form className="auth-form" onSubmit={submit}>
        <label className="field">
          <span>E-mail</span>
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Senha</span>
          <input
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={mode === "register" ? 10 : undefined}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {mode === "register" && <small>Mínimo de 10 caracteres.</small>}
        </label>
        {mode === "register" && (
          <label className="field">
            <span>Código de convite (se exigido)</span>
            <input
              type="password"
              autoComplete="off"
              maxLength={128}
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
            />
          </label>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>
      <p className="auth-switch">
        {mode === "login" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
        >
          {mode === "login" ? "Criar conta" : "Entrar"}
        </button>
      </p>
      <p className="auth-security">
        Senhas não são armazenadas em texto puro. Use HTTPS no ambiente publicado.
      </p>
    </section>
  );
}
