import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Library,
  Mail,
  Check,
  AlertTriangle,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  BookOpen,
  KeyRound,
  Info,
  ScanLine,
  BarChart3,
  UserCheck,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Glass, Magnetic, PRIMARY } from "../ui/primitives";
import { AuthMode, UserRole } from "../../utils/storage";

const isValidUsmbaEmail = (email: string): boolean => {
  return /^[^\s@]+@usmba\.ac\.ma$/i.test(email.trim());
};

const deriveNameFromEmail = (email: string): string => {
  const local = email.split("@")[0] || "Utilisateur";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
};

interface GoogleAccountPreset {
  name: string;
  email: string;
  subtitle: string;
  initials: string;
  accent: string;
}

const GOOGLE_PRESETS: Record<UserRole, GoogleAccountPreset[]> = {
  consultant: [
    {
      name: "Salma El Idrissi",
      email: "s.elidrissi@usmba.ac.ma",
      subtitle: "Étudiante · Master Informatique & IA",
      initials: "SE",
      accent: "from-emerald-400 to-teal-600",
    },
    {
      name: "Yassine Benali",
      email: "y.benali@usmba.ac.ma",
      subtitle: "Étudiant · Licence Droit & Sc. Politiques",
      initials: "YB",
      accent: "from-teal-400 to-cyan-600",
    },
    {
      name: "Nour Amrani",
      email: "n.amrani@usmba.ac.ma",
      subtitle: "Étudiante · Master Littératures & Langues",
      initials: "NA",
      accent: "from-sky-400 to-emerald-500",
    },
  ],
  manager: [
    {
      name: "Pr. Karim Alaoui",
      email: "k.alaoui@usmba.ac.ma",
      subtitle: "Gestionnaire principal · Faculté des Sciences",
      initials: "KA",
      accent: "from-indigo-400 to-violet-600",
    },
    {
      name: "Dr. Nadia Berrada",
      email: "n.berrada@usmba.ac.ma",
      subtitle: "Conservatrice en chef · Bibliothèque USMBA",
      initials: "NB",
      accent: "from-violet-400 to-fuchsia-600",
    },
  ],
};

function GoogleLogo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function Login({
  onEnter,
}: {
  onEnter: (
    email: string,
    role: UserRole,
    remember: boolean,
    authMode: AuthMode,
    displayName?: string
  ) => void;
}) {
  const [activePortal, setActivePortal] = useState<UserRole>("consultant");

  // Client form state - EMPTY BY DEFAULT
  const [clientEmail, setClientEmail] = useState("");
  const [clientRemember, setClientRemember] = useState(false);

  // Manager form state - EMPTY BY DEFAULT
  const [managerEmail, setManagerEmail] = useState("");
  const [managerPassword, setManagerPassword] = useState("");
  const [managerPin, setManagerPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [managerRemember, setManagerRemember] = useState(false);

  // Status feedback
  const [clientSubmitted, setClientSubmitted] = useState(false);
  const [managerSubmitted, setManagerSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Google OAuth / SSO Modal state
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [googlePendingEmail, setGooglePendingEmail] = useState<string | null>(null);

  // Real-time validations
  const clientEmailValid = isValidUsmbaEmail(clientEmail);
  const managerEmailValid = isValidUsmbaEmail(managerEmail);
  const managerPasswordValid = managerPassword.length >= 6;
  const managerPinValid = /^\d{4}$/.test(managerPin.trim());

  useEffect(() => {
    if (!googleModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !googlePendingEmail) {
        setGoogleModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [googleModalOpen, googlePendingEmail]);

  const handleClientSubmit = (e: FormEvent) => {
    e.preventDefault();
    setClientSubmitted(true);
    setError("");

    if (!clientEmail.trim()) {
      setError("Veuillez saisir votre adresse email académique.");
      return;
    }
    if (!clientEmailValid) {
      setError(
        "Adresse invalide : L'extension académique obligatoire @usmba.ac.ma est requise (ex: etudiant@usmba.ac.ma)."
      );
      return;
    }

    const normalizedEmail = clientEmail.trim().toLowerCase();
    setSuccess(true);
    window.setTimeout(() => {
      onEnter(normalizedEmail, "consultant", clientRemember, "email");
    }, 350);
  };

  const handleManagerSubmit = (e: FormEvent) => {
    e.preventDefault();
    setManagerSubmitted(true);
    setError("");

    if (!managerEmail.trim()) {
      setError("Veuillez renseigner votre email de gestion.");
      return;
    }
    if (!managerEmailValid) {
      setError(
        "Adresse invalide : L'email de gestion doit obligatoirement comporter le domaine académique @usmba.ac.ma."
      );
      return;
    }
    if (!managerPasswordValid) {
      setError("Le mot de passe de gestion doit comporter au moins 6 caractères.");
      return;
    }
    if (!managerPinValid) {
      setError("Le code de sécurité Guichet doit être un code PIN à 4 chiffres (ex: 2026).");
      return;
    }

    const normalizedEmail = managerEmail.trim().toLowerCase();
    setSuccess(true);
    window.setTimeout(() => {
      onEnter(normalizedEmail, "manager", managerRemember, "email");
    }, 350);
  };

  const openGoogleModal = () => {
    setError("");
    setGoogleError("");
    setCustomGoogleEmail("");
    setGooglePendingEmail(null);
    setGoogleModalOpen(true);
  };

  const completeGoogleLogin = (email: string, name?: string) => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) || !isValidUsmbaEmail(cleaned)) {
      setGoogleError("Seuls les comptes institutionnels Google @usmba.ac.ma sont autorisés");
      return;
    }

    setGoogleError("");
    setGooglePendingEmail(cleaned);
    const displayName = name?.trim() || deriveNameFromEmail(cleaned);

    window.setTimeout(() => {
      setGoogleModalOpen(false);
      setGooglePendingEmail(null);
      setSuccess(true);
      // Save Google SSO session directly to localStorage (remember = true)
      onEnter(cleaned, activePortal, true, "google", displayName);
    }, 450);
  };

  const handleCustomGoogleSubmit = (e: FormEvent) => {
    e.preventDefault();
    completeGoogleLogin(customGoogleEmail);
  };

  const googleModalContent =
    googleModalOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-sso-title"
            onClick={() => {
              if (!googlePendingEmail) setGoogleModalOpen(false);
            }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              inset: 0,
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              backgroundColor: "rgba(0, 0, 0, 0.8)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "92%",
                maxWidth: "460px",
                maxHeight: "88vh",
                display: "flex",
                flexDirection: "column",
              }}
              className="relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#121622] text-white shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9)]"
            >
              {/* Google OAuth Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#171c2b] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm">
                    <GoogleLogo size={18} />
                  </div>
                  <div>
                    <h2 id="google-sso-title" className="text-sm font-semibold text-white">
                      Connexion avec Google
                    </h2>
                    <p className="text-[11px] text-white/55">
                      Google Workspace · Université Sidi Mohamed Ben Abdellah
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(googlePendingEmail)}
                  onClick={() => setGoogleModalOpen(false)}
                  aria-label="Fermer la sélection de compte Google"
                  className="rounded-full bg-white/10 p-1.5 text-white/60 hover:bg-white/20 hover:text-white transition disabled:opacity-40"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs">
                  <span className="text-white/65">Application : <strong className="text-white">L'Atelier des Savoirs</strong></span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                      activePortal === "consultant"
                        ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                        : "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
                    }`}
                  >
                    {activePortal === "consultant" ? "Espace Client" : "Espace Gestionnaire"}
                  </span>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-white/75">
                    Choisissez un compte Google USMBA :
                  </p>
                  <div className="space-y-2">
                    {GOOGLE_PRESETS[activePortal].map((account) => {
                      const isPending = googlePendingEmail === account.email;
                      return (
                        <button
                          key={account.email}
                          type="button"
                          disabled={Boolean(googlePendingEmail)}
                          onClick={() => completeGoogleLogin(account.email, account.name)}
                          className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-60"
                        >
                          <div
                            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br ${account.accent} text-xs font-bold text-white shadow`}
                          >
                            {account.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-white">{account.name}</p>
                            <p className="truncate font-mono text-xs text-white/70">{account.email}</p>
                            <p className="truncate text-[11px] text-white/45">{account.subtitle}</p>
                          </div>
                          <div className="shrink-0 text-white/40 group-hover:text-white transition">
                            {isPending ? (
                              <Loader2 size={16} className="animate-spin text-cyan-300" />
                            ) : (
                              <ArrowRight size={16} />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Google Account Form */}
                <form
                  onSubmit={handleCustomGoogleSubmit}
                  noValidate
                  className="space-y-2.5 border-t border-white/10 pt-4"
                >
                  <label
                    htmlFor="google-custom-email"
                    className="flex items-center justify-between text-xs font-medium text-white/80"
                  >
                    <span>Utiliser un autre compte Google</span>
                    <span className="font-mono text-[11px] text-white/45">@usmba.ac.ma</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 focus-within:border-blue-400/70 transition">
                      <Mail size={15} className="text-white/40 shrink-0" />
                      <input
                        id="google-custom-email"
                        type="email"
                        disabled={Boolean(googlePendingEmail)}
                        value={customGoogleEmail}
                        onChange={(e) => {
                          setCustomGoogleEmail(e.target.value);
                          if (googleError) setGoogleError("");
                        }}
                        placeholder="prenom.nom@usmba.ac.ma"
                        className="w-full bg-transparent text-xs sm:text-sm text-white outline-none placeholder:text-white/30"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={Boolean(googlePendingEmail)}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-[#1f1f1f] hover:bg-gray-100 transition disabled:opacity-50 shrink-0"
                    >
                      {googlePendingEmail &&
                      googlePendingEmail === customGoogleEmail.trim().toLowerCase() ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        "Valider"
                      )}
                    </button>
                  </div>

                  {googleError && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
                    >
                      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-300" />
                      <span>{googleError}</span>
                    </p>
                  )}

                  {googlePendingEmail && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200"
                    >
                      <Loader2 size={14} className="animate-spin shrink-0" />
                      <span>Authentification SSO réussie pour {googlePendingEmail}…</span>
                    </p>
                  )}
                </form>

                <p className="text-center text-[11px] leading-relaxed text-white/40">
                  L'authentification unique Google Workspace vérifie l'appartenance au domaine universitaire{" "}
                  <span className="font-mono text-white/60">@usmba.ac.ma</span>.
                </p>
              </div>
            </motion.div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative grid min-h-[calc(100vh-72px)] place-items-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        className="w-full max-w-xl"
      >
        <Glass
          className="p-5 sm:p-8"
          glow={activePortal === "consultant" ? "rgba(52,211,153,.35)" : "rgba(139,92,246,.45)"}
        >
          {/* Logo & Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <div
                className={`grid h-12 w-12 place-items-center rounded-2xl transition-all duration-300 ${
                  activePortal === "consultant"
                    ? "bg-gradient-to-br from-emerald-400 to-teal-600 shadow-[0_0_24px_rgba(52,211,153,.4)]"
                    : "bg-gradient-to-br from-indigo-400 to-violet-600 shadow-[0_0_24px_rgba(139,92,246,.4)]"
                }`}
              >
                <Library size={24} className="text-white" />
              </div>
              <div>
                <h1 className="font-display text-2xl sm:text-3xl leading-none">L'Atelier des Savoirs</h1>
                <p className="mt-1 text-xs sm:text-sm text-white/50">
                  Bibliothèque universitaire USMBA · Accès sécurisé
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-medium border ${
                activePortal === "consultant"
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-indigo-400/30 bg-indigo-400/10 text-indigo-300"
              }`}
            >
              Domaine : @usmba.ac.ma
            </span>
          </div>

          {/* Portal Switcher Tabs */}
          <div className="mb-6">
            <p className="mb-2 text-xs uppercase tracking-wider text-white/50 font-medium">
              Espace de connexion :
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-black/40 p-1.5 ring-1 ring-white/10">
              <button
                type="button"
                onClick={() => {
                  setActivePortal("consultant");
                  setError("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-xs sm:text-sm font-medium transition-all ${
                  activePortal === "consultant"
                    ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 shadow-[0_0_20px_-4px_rgba(52,211,153,.5)]"
                    : "text-white/55 hover:bg-white/5 hover:text-white"
                }`}
              >
                <BookOpen size={16} />
                <span>Espace Client</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePortal("manager");
                  setError("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-xs sm:text-sm font-medium transition-all ${
                  activePortal === "manager"
                    ? "bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 shadow-[0_0_20px_-4px_rgba(139,92,246,.5)]"
                    : "text-white/55 hover:bg-white/5 hover:text-white"
                }`}
              >
                <ShieldCheck size={16} />
                <span>Espace Gestionnaire</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activePortal === "consultant" ? (
              /* ================= CLIENT / CONSULTANT PORTAL ================= */
              <motion.div
                key="client-portal"
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 14 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-200">
                  <div className="flex items-start gap-2.5">
                    <Info size={16} className="shrink-0 text-emerald-300 mt-0.5" />
                    <div>
                      <p className="font-semibold text-emerald-100">
                        Consultation du catalogue & disponibilité
                      </p>
                      <p className="mt-1 text-emerald-200/80">
                        Consultez librement les 50 ouvrages et vérifiez leur disponibilité en rayon en temps réel.
                        <strong className="block mt-1 text-emerald-100 font-medium">
                          Réservation en ligne désactivée : les prêts s'effectuent sur place au guichet de la bibliothèque.
                        </strong>
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleClientSubmit} noValidate className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="client-email"
                      className="mb-1.5 flex items-center justify-between text-xs sm:text-sm text-white/80 font-medium"
                    >
                      <span>Email académique obligatoire</span>
                      <span className="text-[11px] font-mono text-emerald-400">@usmba.ac.ma</span>
                    </label>
                    <div className="flex items-center gap-3 rounded-2xl bg-black/40 px-4 py-3.5 ring-1 ring-white/10 focus-within:ring-emerald-400/60 transition">
                      <Mail size={18} className="text-white/40 shrink-0" />
                      <input
                        id="client-email"
                        type="email"
                        autoComplete="email"
                        value={clientEmail}
                        onChange={(e) => {
                          setClientEmail(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="exemple: s.elidrissi@usmba.ac.ma"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-white/25"
                      />
                      {clientEmailValid && (
                        <span
                          className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400 text-black shrink-0"
                          title="Email académique valide"
                        >
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    {clientSubmitted && !clientEmailValid && (
                      <p className="pt-1.5 text-xs text-rose-300 flex items-center gap-1">
                        <AlertTriangle size={13} /> L'adresse email doit obligatoirement se terminer par @usmba.ac.ma
                      </p>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={clientRemember}
                      onChange={(e) => setClientRemember(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-500"
                    />
                    Mémoriser ma session de consultation
                  </label>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200"
                    >
                      {error}
                    </p>
                  )}

                  {success && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200"
                    >
                      <Check size={14} /> Accès accordé. Chargement du catalogue des ouvrages…
                    </p>
                  )}

                  <Magnetic
                    type="submit"
                    disabled={success}
                    className="min-h-12 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 font-medium text-black shadow-[0_0_25px_-5px_rgba(52,211,153,.5)] hover:brightness-110 transition disabled:opacity-50"
                  >
                    Se connecter avec mon Email Académique
                  </Magnetic>
                </form>

                {/* GOOGLE OAUTH / SSO SECTION */}
                <div className="pt-2 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[11px] uppercase tracking-wider text-white/40">ou</span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <button
                    type="button"
                    disabled={success}
                    onClick={openGoogleModal}
                    className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium text-[#1f1f1f] shadow-md transition hover:bg-gray-100 active:scale-[0.99] disabled:opacity-50"
                  >
                    <GoogleLogo size={18} />
                    <span>Continuer avec Google</span>
                  </button>
                </div>
              </motion.div>
            ) : (
              /* ================= MANAGER / BIBLIOTHÉCAIRE PORTAL ================= */
              <motion.div
                key="manager-portal"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/10 p-4 text-xs leading-relaxed text-indigo-200">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck size={18} className="shrink-0 text-indigo-300 mt-0.5" />
                    <div>
                      <p className="font-semibold text-indigo-100">
                        Espace réservé au personnel de bibliothèque
                      </p>
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-indigo-200/80">
                        <span className="inline-flex items-center gap-1 bg-indigo-500/20 px-2 py-0.5 rounded-md">
                          <BarChart3 size={11} /> Tableaux & Diagrammes de stock
                        </span>
                        <span className="inline-flex items-center gap-1 bg-indigo-500/20 px-2 py-0.5 rounded-md">
                          <ScanLine size={11} /> Scanner USB & Caméra
                        </span>
                        <span className="inline-flex items-center gap-1 bg-indigo-500/20 px-2 py-0.5 rounded-md">
                          <UserCheck size={11} /> Guichet d'emprunt sur place
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleManagerSubmit} noValidate className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="manager-email"
                      className="mb-1.5 flex items-center justify-between text-xs sm:text-sm text-white/80 font-medium"
                    >
                      <span>Email académique de gestion</span>
                      <span className="text-[11px] font-mono text-indigo-400">@usmba.ac.ma</span>
                    </label>
                    <div className="flex items-center gap-3 rounded-2xl bg-black/40 px-4 py-3 ring-1 ring-white/10 focus-within:ring-indigo-400/60 transition">
                      <Mail size={18} className="text-white/40 shrink-0" />
                      <input
                        id="manager-email"
                        type="email"
                        autoComplete="email"
                        value={managerEmail}
                        onChange={(e) => {
                          setManagerEmail(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="exemple: k.alaoui@usmba.ac.ma"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-white/25"
                      />
                      {managerEmailValid && (
                        <span
                          className="grid h-6 w-6 place-items-center rounded-full bg-indigo-400 text-black shrink-0"
                          title="Email académique valide"
                        >
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    {managerSubmitted && !managerEmailValid && (
                      <p className="pt-1.5 text-xs text-rose-300 flex items-center gap-1">
                        <AlertTriangle size={13} /> L'adresse email de gestion doit comporter l'extension @usmba.ac.ma
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="manager-pwd" className="mb-1.5 block text-xs text-white/80 font-medium">
                        Mot de passe administrateur
                      </label>
                      <div className="flex items-center gap-2 rounded-2xl bg-black/40 px-3.5 py-3 ring-1 ring-white/10 focus-within:ring-indigo-400/60 transition">
                        <LockKeyhole size={16} className="text-white/40 shrink-0" />
                        <input
                          id="manager-pwd"
                          type={showPassword ? "text" : "password"}
                          value={managerPassword}
                          onChange={(e) => {
                            setManagerPassword(e.target.value);
                            if (error) setError("");
                          }}
                          placeholder="Min. 6 caractères"
                          className="w-full bg-transparent text-sm outline-none placeholder:text-white/25"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-white/45 hover:text-white p-1"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="manager-pin" className="mb-1.5 block text-xs text-white/80 font-medium">
                        Code Guichet (Double Auth)
                      </label>
                      <div className="flex items-center gap-2 rounded-2xl bg-black/40 px-3.5 py-3 ring-1 ring-white/10 focus-within:ring-indigo-400/60 transition">
                        <KeyRound size={16} className="text-white/40 shrink-0" />
                        <input
                          id="manager-pin"
                          type="password"
                          maxLength={4}
                          value={managerPin}
                          onChange={(e) => {
                            setManagerPin(e.target.value);
                            if (error) setError("");
                          }}
                          placeholder="PIN 4 chiffres"
                          className="w-full bg-transparent text-sm tracking-widest font-mono outline-none placeholder:text-white/25"
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={managerRemember}
                      onChange={(e) => setManagerRemember(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-500"
                    />
                    Garder ma session de gestion ouverte
                  </label>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200"
                    >
                      {error}
                    </p>
                  )}

                  {success && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200"
                    >
                      <ShieldCheck size={16} /> Authentification gestionnaire validée. Chargement du centre de pilotage…
                    </p>
                  )}

                  <Magnetic
                    type="submit"
                    disabled={success}
                    className={`${PRIMARY} min-h-12 w-full rounded-2xl disabled:opacity-50`}
                  >
                    Se connecter à l'Espace Gestionnaire
                  </Magnetic>
                </form>

                {/* GOOGLE OAUTH / SSO SECTION */}
                <div className="pt-2 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[11px] uppercase tracking-wider text-white/40">ou</span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <button
                    type="button"
                    disabled={success}
                    onClick={openGoogleModal}
                    className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-medium text-[#1f1f1f] shadow-md transition hover:bg-gray-100 active:scale-[0.99] disabled:opacity-50"
                  >
                    <GoogleLogo size={18} />
                    <span>Continuer avec Google</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Glass>
      </motion.div>

      {/* Google OAuth Account Chooser Modal */}
      {googleModalContent}
    </div>
  );
}
