import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/store/useAuth";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { enterAsAdmin, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formValues, setFormValues] = useState({
    email: "admin@finmag.local",
    password: "finmag-demo",
    remember: true,
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate({ to: "/" });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = (event) => {
    event.preventDefault();
    enterAsAdmin();
    navigate({ to: "/" });
  };

  const updateField = (field, value) => {
    setFormValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/30 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar-bg p-10 lg:flex">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(79,141,253,0.18),transparent_36%),linear-gradient(315deg,rgba(20,184,166,0.14),transparent_40%)]" />
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25">
                <BarChart2 size={22} />
              </div>
              <div>
                <p className="text-2xl font-extrabold leading-none tracking-tight">
                  FinMAG
                </p>
                <p className="mt-1 text-xs font-medium text-text-dim">
                  MAG Distribution
                </p>
              </div>
            </div>

            <div className="mt-16 max-w-md">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <ShieldCheck size={14} />
                Espace analytique sécurisé
              </p>
              <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-foreground">
                Connectez-vous à votre tableau de bord financier.
              </h1>
              <p className="mt-4 text-sm leading-6 text-text-muted">
                accédez aux rapports de vente, de comptabilité et de prévisions
                depuis un espace unifié.
              </p>
            </div>
          </div>

          <div className="relative z-10 grid gap-3">
            <div className="rounded-xl border border-border/70 bg-card/80 p-4 backdrop-blur">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-text-dim">
                    Chiffre d'affaires
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    1.28M TND
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-chart-green/15 text-chart-green">
                  <TrendingUp size={20} />
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-hover">
                <div className="h-full w-[72%] rounded-full bg-chart-green" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                ["Clients", "248"],
                ["Factures", "1 430"],
                ["Marge", "18.6%"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-border/70 bg-card/75 p-4"
                >
                  <p className="text-[11px] font-medium text-text-dim">
                    {label}
                  </p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <main className="flex items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                <BarChart2 size={20} />
              </div>
              <span className="text-2xl font-extrabold tracking-tight">
                FinMAG
              </span>
            </div>

            <div className="mb-8">
              <p className="text-sm font-semibold text-primary">
                Authentification
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                Bienvenue
              </h2>
              <p className="mt-2 text-sm leading-6 text-text-muted">
                Renseignez vos identifiants pour accéder à votre espace FinMAG.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-dim">
                  Email
                </span>
                <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-input bg-background px-3 text-sm text-foreground transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                  <Mail size={18} className="text-text-dim" />
                  <input
                    type="email"
                    value={formValues.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-dim"
                    placeholder="admin@finmag.local"
                    autoComplete="email"
                  />
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-dim">
                  Mot de passe
                </span>
                <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-input bg-background px-3 text-sm text-foreground transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                  <Lock size={18} className="text-text-dim" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formValues.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-dim"
                    placeholder="Mot de passe"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-text-dim transition-colors hover:bg-surface-hover hover:text-foreground"
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <label className="flex items-center gap-2 text-text-muted">
                  <input
                    type="checkbox"
                    checked={formValues.remember}
                    onChange={(event) =>
                      updateField("remember", event.target.checked)
                    }
                    className="h-4 w-4 rounded border-input bg-background text-primary accent-primary"
                  />
                  Se souvenir de moi
                </label>
                <button
                  type="button"
                  className="font-semibold text-primary transition-colors hover:text-primary/80"
                >
                  Mot de passe oublie
                </button>
              </div>

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 focus:ring-offset-background"
              >
                Se connecter
                <ArrowRight size={18} />
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-text-dim">
              FinMAG Dashboard
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
