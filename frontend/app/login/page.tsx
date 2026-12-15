"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, dashboardPathForRoles, errorMessage, saveAuth, type AuthUser } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("expired")) {
      setError("Session expirée : veuillez vous reconnecter.");
    }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, device_name: "solima-pwa" }),
      });
      saveAuth(res.token, res.user);
      router.push(dashboardPathForRoles(res.user.roles));
    } catch (err) {
      setError(errorMessage(err, "Connexion impossible."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-solima-pearl px-4 py-14">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-solima-green">
          Espace interne &amp; PWA terrain
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-solima-ink">Connexion équipe SOLIMA</h1>
        <p className="mt-1.5 text-sm text-gray-600">
          Accès réservé aux coordinateurs, personnels médicaux et logisticiens.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-solima-red">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="label-field">Adresse e-mail professionnelle</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Mot de passe</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? "Authentification..." : "Accéder à l'espace terrain"}
          </button>
        </form>
      </div>
    </div>
  );
}
