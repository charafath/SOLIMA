"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, clearAuth, dashboardPathForRoles, errorMessage, getToken, saveAuth, type AuthUser } from "@/lib/api";
import { Icon } from "@/components/icons";

/** Première connexion : le mot de passe temporaire donné par l'administration doit être remplacé avant tout accès. */
export default function ChangePasswordPage() {
  const router = useRouter();
  const [form, setForm] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!getToken()) router.replace("/login"); }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.password_confirmation) { setError("Les deux nouveaux mots de passe ne correspondent pas."); return; }
    setBusy(true); setError(null);
    try {
      const res = await apiFetch<{ user: AuthUser }>("/auth/password", { method: "POST", body: JSON.stringify(form) });
      saveAuth(getToken() ?? "", res.user);
      router.replace(dashboardPathForRoles(res.user.roles));
    } catch (err) { setError(errorMessage(err, "Le mot de passe n’a pas pu être modifié.")); }
    finally { setBusy(false); }
  }

  async function logout() {
    try { await apiFetch("/auth/logout", { method: "POST" }); } catch { /* session déjà fermée */ }
    clearAuth();
    router.replace("/login");
  }

  const field = (name: keyof typeof form, label: string, autoComplete: string, hint?: string) => (
    <div>
      <label htmlFor={name} className="label-field">{label}</label>
      <input id={name} type="password" required minLength={name === "current_password" ? 1 : 12} autoComplete={autoComplete} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className="input-field" />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );

  return (
    <div className="bg-[#eef1f6] px-4 py-14">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-solima-red"><Icon name="shield" className="h-7 w-7" /></span>
        <h1 className="mt-4 text-2xl font-extrabold text-solima-ink">Créez votre mot de passe</h1>
        <p className="mt-2 text-sm text-slate-600">Pour votre sécurité, remplacez le mot de passe temporaire reçu de l’administration avant d’accéder à votre espace.</p>
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {field("current_password", "Mot de passe temporaire", "current-password")}
          {field("password", "Nouveau mot de passe", "new-password", "12 caractères minimum, différent du mot de passe temporaire.")}
          {field("password_confirmation", "Confirmer le nouveau mot de passe", "new-password")}
          <button disabled={busy} className="btn-primary w-full py-3.5">{busy ? "Enregistrement…" : "Enregistrer et accéder à mon espace"}</button>
        </form>
        <button type="button" onClick={() => void logout()} className="mt-4 w-full text-center text-sm font-semibold text-slate-500 hover:text-solima-red">Se déconnecter</button>
      </div>
    </div>
  );
}
