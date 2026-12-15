"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, dashboardPathForRoles, errorMessage, saveAuth, type AuthUser } from "@/lib/api";
import { Icon } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="bg-[#eef1f6] px-4 py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">
        <div className="relative min-h-[280px] md:min-h-[560px]">
          <Image src="/images/hero-1.jpg" alt="Soignante SOLIMA avec une patiente au Bénin" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[60%_center]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081226]/85 via-[#081226]/20 to-transparent" />
          <div className="absolute left-6 top-6 rounded-2xl bg-white/95 p-3 shadow-lg">
            <Image src="/logo.png" alt="SOLIMA" width={80} height={80} className="h-16 w-auto" />
          </div>
          <p className="absolute bottom-7 left-6 right-6 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            Ensemble, faisons avancer l’accès aux soins <span className="italic text-red-400">en Afrique</span>
          </p>
        </div>

        <div className="flex flex-col justify-center p-7 sm:p-10">
          <h1 className="text-2xl font-extrabold text-solima-ink sm:text-3xl">Connexion à votre espace</h1>
          <p className="mt-1.5 text-sm text-gray-600">Accédez à votre tableau de bord SOLIMA</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <span className="flex items-center justify-center gap-2 rounded-xl bg-solima-red px-4 py-3 text-sm font-bold text-white shadow-sm">
              <Icon name="user" className="h-4 w-4" /> Connexion
            </span>
            <Link href="/partenaires/inscription" className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-bold text-solima-ink hover:bg-gray-50">
              <Icon name="plus" className="h-4 w-4" /> Inscription
            </Link>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-solima-red">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label-field">Adresse e-mail</label>
              <input id="email" type="email" required autoComplete="email" placeholder="Entrez votre e-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="password" className="label-field">Mot de passe</label>
              <div className="relative">
                <input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" placeholder="Entrez votre mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field pr-11" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-gray-500 hover:text-solima-ink">
                  <Icon name={showPassword ? "eye-off" : "eye"} className="h-5 w-5" />
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 py-3.5">
              {loading ? "Connexion…" : <>Se connecter <Icon name="arrow-right" className="h-4 w-4" /></>}
            </button>
          </form>

          <p className="mt-8 border-t border-gray-100 pt-5 text-center text-sm text-gray-500">Solidarité • Santé • Espoir</p>
        </div>
      </div>
    </div>
  );
}
