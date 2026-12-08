import { FormEvent, useMemo, useState } from "react";
import { INITIAL_AI_PREVIEW } from "../data/seedData";
import {
  AiVetSummary,
  HouseholdProfile,
  MealEntry,
  STITCH_IMAGES,
  VetAppointment,
} from "../types";
import {
  downloadAppointmentIcs,
  formatDaysUntil,
  formatFrenchDateOnly,
  formatFullFrenchDateTime,
} from "../utils/formatters";
import { ResilientImage } from "./ResilientImage";

interface VetAiViewProps {
  household: HouseholdProfile;
  meals: MealEntry[];
  appointments: VetAppointment[];
  isCloudSynced: boolean;
  onAddAppointment: (
    appt: Omit<VetAppointment, "id" | "authorId">
  ) => Promise<void>;
  onUpdateAppointment: (
    id: string,
    updates: Partial<VetAppointment>
  ) => Promise<void>;
}

export function VetAiView({
  household,
  meals,
  appointments,
  isCloudSynced,
  onAddAppointment,
  onUpdateAppointment,
}: VetAiViewProps) {
  const [aiSummary, setAiSummary] = useState<AiVetSummary>(INITIAL_AI_PREVIEW);
  const [aiOpen, setAiOpen] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  // Modals
  const [apptModalMode, setApptModalMode] = useState<
    null | "create" | "edit"
  >(null);
  const [prescriptionAppt, setPrescriptionAppt] =
    useState<VetAppointment | null>(null);

  // Form state for create/edit appointment
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("Vaccination & Prévention");
  const [formClinic, setFormClinic] = useState(
    "Clinique Vétérinaire des Lilas"
  );
  const [formDoctor, setFormDoctor] = useState("Dr. Martin");
  const [formAddress, setFormAddress] = useState(
    "12 rue des Fleurs, 75020 Paris"
  );
  const [formDateLocal, setFormDateLocal] = useState("");
  const [formSummary, setFormSummary] = useState("");
  const [formReminder, setFormReminder] = useState(true);
  const [savingAppt, setSavingAppt] = useState(false);

  const upcomingAppointment = useMemo(
    () =>
      [...appointments]
        .filter((a) => a.status === "upcoming")
        .sort(
          (a, b) =>
            new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
        )[0] ?? null,
    [appointments]
  );

  const pastAppointments = useMemo(
    () =>
      [...appointments]
        .filter((a) => a.status === "completed")
        .sort(
          (a, b) =>
            new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
        ),
    [appointments]
  );

  const visibleHistory = showAllHistory
    ? pastAppointments
    : pastAppointments.slice(0, 1);

  async function handleGenerateAiSummary() {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiOpen(true);

    try {
      const response = await fetch("/api/vet-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          petName: household.petName,
          petAge: household.petAge,
          petWeightKg: household.petWeightKg,
          meals: meals.slice(0, 30),
          appointments: appointments.slice(0, 10),
        }),
      });
      const rawBody = await response.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
      } catch {
        throw new Error(
          "Le serveur backend (/api/vet-summary) n'a pas renvoyé de JSON valide. Rechargez la page puis réessayez."
        );
      }

      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Impossible de contacter l'assistant IA."
        );
      }
      setAiSummary({
        score: Number(data.score) || 90,
        summary: String(data.summary || ""),
        digestiveStatus:
          String(data.digestiveStatus || "") || "Synthèse d'appétit & digestion",
        croquettesPct: Number(data.croquettesPct) || 50,
        pateePct: Number(data.pateePct) || 40,
        friandisesPct: Number(data.friandisesPct) || 10,
        suggestedQuestions: Array.isArray(data.suggestedQuestions)
          ? data.suggestedQuestions.slice(0, 3).map(String)
          : INITIAL_AI_PREVIEW.suggestedQuestions,
        recommendedDailyGrams: Number(data.recommendedDailyGrams) || 130,
        generatedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Erreur lors de la génération du bilan."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function buildShareText(): string {
    return [
      `Bilan vétérinaire de ${household.petName} (${household.petAge}, ${household.petWeightKg} kg)`,
      `Score appétit : ${aiSummary.score}/100`,
      "",
      aiSummary.summary,
      "",
      `Répartition : ${aiSummary.croquettesPct}% croquettes, ${aiSummary.pateePct}% pâtée, ${aiSummary.friandisesPct}% friandises (ration conseillée : ${aiSummary.recommendedDailyGrams}g/j).`,
      "",
      "Questions pour le vétérinaire :",
      ...aiSummary.suggestedQuestions.map((q, idx) => `${idx + 1}. ${q}`),
    ].join("\n");
  }

  async function handleCopyNotes() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  function handleEmailNotes() {
    const subject = encodeURIComponent(
      `Bilan nutrition & santé — ${household.petName}`
    );
    const body = encodeURIComponent(buildShareText());
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  function openCreateApptModal() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(14, 30, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    setFormTitle("Consultation de suivi");
    setFormCategory("Prévention & Suivi");
    setFormClinic("Clinique Vétérinaire des Lilas");
    setFormDoctor("Dr. Martin");
    setFormAddress("12 rue des Fleurs, 75020 Paris");
    setFormDateLocal(localStr);
    setFormSummary("Contrôle général et pesée");
    setFormReminder(true);
    setApptModalMode("create");
  }

  function openEditApptModal(appt: VetAppointment) {
    const d = new Date(appt.dateIso);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    setFormTitle(appt.title);
    setFormCategory(appt.category);
    setFormClinic(appt.clinicName);
    setFormDoctor(appt.doctorName);
    setFormAddress(appt.address);
    setFormDateLocal(localStr);
    setFormSummary(appt.summary);
    setFormReminder(appt.reminderEnabled);
    setApptModalMode("edit");
  }

  async function handleSaveAppointment(e: FormEvent) {
    e.preventDefault();
    if (savingAppt) return;
    setSavingAppt(true);
    try {
      const parsedDate = new Date(formDateLocal);
      const dateIso = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      if (apptModalMode === "edit" && upcomingAppointment) {
        await onUpdateAppointment(upcomingAppointment.id, {
          title: formTitle.trim() || upcomingAppointment.title,
          category: formCategory.trim() || upcomingAppointment.category,
          clinicName: formClinic.trim() || upcomingAppointment.clinicName,
          doctorName: formDoctor.trim() || upcomingAppointment.doctorName,
          address: formAddress.trim() || upcomingAppointment.address,
          dateIso,
          summary: formSummary.trim() || upcomingAppointment.summary,
          reminderEnabled: formReminder,
        });
      } else {
        await onAddAppointment({
          title: formTitle.trim() || "Visite vétérinaire",
          category: formCategory.trim() || "Suivi",
          clinicName: formClinic.trim() || "Clinique Vétérinaire",
          doctorName: formDoctor.trim() || "Dr. Martin",
          address: formAddress.trim() || "Paris",
          dateIso,
          summary: formSummary.trim() || "Bilan complet",
          weightKg: household.petWeightKg,
          status: "upcoming",
          reminderEnabled: formReminder,
        });
      }
      setApptModalMode(null);
    } finally {
      setSavingAppt(false);
    }
  }

  const totalPct =
    aiSummary.croquettesPct + aiSummary.pateePct + aiSummary.friandisesPct ||
    100;
  const croqWidth = Math.round((aiSummary.croquettesPct / totalPct) * 100);
  const pateeWidth = Math.max(0, 100 - croqWidth);

  return (
    <div className="flex flex-col px-4 sm:px-5 lg:px-8 pb-10">
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 w-full">
        {/* Left Column on Desktop: Flynn Summary + Gemini AI Assistant */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* Flynn Health Header */}
          <section className="flex items-center justify-between bg-surface-container-low rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="relative">
                <ResilientImage
                  src={STITCH_IMAGES.flynnVet}
                  alt={`Portrait de ${household.petName}`}
                  className="w-14 h-14 rounded-full object-cover shadow-[0_4px_12px_rgba(158,60,38,0.15)]"
                  fallbackIcon="pets"
                />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined material-symbols-filled text-[13px]">
                    favorite
                  </span>
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-[18px] leading-6 font-semibold text-on-surface">
                    {household.petName}
                  </h1>
                  <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container-highest px-2 py-0.5 rounded-full tabular-nums">
                    {household.petAge} •{" "}
                    {household.petWeightKg.toFixed(2).replace(".", ",")} kg
                  </span>
                </div>
                <p className="text-[14px] text-on-surface-variant flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined material-symbols-filled text-[16px] text-tertiary">
                    check_circle
                  </span>
                  <span>Suivi actif • Carnet à jour</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">
                {isCloudSynced ? "Synchronisé" : "Foyer"}
              </span>
              <span className="text-[12px] text-tertiary font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                {isCloudSynced ? "Cloud live" : "Prêt"}
              </span>
            </div>
          </section>

          {/* Assistant IA Block */}
          <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-surface-container-lowest via-surface-container to-surface-container-low p-4 sm:p-5 shadow-[0_4px_20px_-2px_rgba(44,48,46,0.06),0_2px_8px_-1px_rgba(224,109,83,0.08)]">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-secondary-fixed/40 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-primary-fixed/40 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-secondary-container via-primary-fixed to-secondary-container text-on-secondary-fixed text-[12px] font-semibold shadow-sm">
                  <span className="material-symbols-outlined material-symbols-filled text-[16px]">
                    auto_awesome
                  </span>
                  <span>Assistant IA • Gemini</span>
                </div>
                <span className="text-[11px] font-semibold text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">
                    query_stats
                  </span>
                  <span>{meals.length} repas analysés</span>
                </span>
              </div>

              <div>
                <h2 className="text-[20px] leading-7 text-on-surface font-extrabold tracking-tight">
                  Préparer le rendez-vous chez le véto
                </h2>
                <p className="text-[14px] leading-5 text-on-surface-variant mt-1">
                  L'IA analyse les derniers jours de repas et l'historique de{" "}
                  {household.petName} pour formuler un bilan d'appétit et des
                  questions ciblées pour le vétérinaire.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerateAiSummary}
                disabled={aiLoading}
                className="w-full h-[52px] rounded-full bg-primary hover:bg-primary-container text-on-primary text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(158,60,38,0.28)] active:scale-[0.98] transition-all disabled:opacity-70"
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    aiLoading ? "animate-spin" : ""
                  }`}
                >
                  {aiLoading ? "progress_activity" : "auto_awesome"}
                </span>
                <span>
                  {aiLoading
                    ? "Analyse des repas en cours..."
                    : "✨ Générer le bilan de consultation"}
                </span>
              </button>

              {aiError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-medium flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] flex-shrink-0 mt-0.5">
                    warning
                  </span>
                  <span>{aiError}</span>
                </div>
              )}

              {aiOpen && (
                <div className="flex flex-col gap-4 pt-1">
                  {/* Synthèse card */}
                  <div className="rounded-xl bg-surface-container-lowest p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[12px] text-tertiary font-bold">
                        <span className="material-symbols-outlined text-[18px]">
                          insights
                        </span>
                        <span>{aiSummary.digestiveStatus}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full tabular-nums">
                        Score {aiSummary.score}/100
                      </span>
                    </div>

                    <p className="text-[14px] leading-relaxed text-on-surface">
                      📊 {aiSummary.summary}
                    </p>

                    <div className="pt-1">
                      <div className="flex justify-between items-center text-[11px] font-semibold text-on-surface-variant mb-1 tabular-nums">
                        <span>
                          Croquettes ({aiSummary.croquettesPct}%)
                        </span>
                        <span>
                          Pâtée ({aiSummary.pateePct}%) • Friandises (
                          {aiSummary.friandisesPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden flex">
                        <div
                          className="h-full bg-primary rounded-l-full transition-all duration-300"
                          style={{ width: `${croqWidth}%` }}
                        />
                        <div
                          className="h-full bg-secondary-container rounded-r-full transition-all duration-300"
                          style={{ width: `${pateeWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Suggested Questions */}
                  <div className="rounded-xl bg-surface-container-lowest p-4 shadow-sm space-y-2.5">
                    <div className="flex items-center gap-1.5 text-primary text-[14px] font-bold">
                      <span className="material-symbols-outlined text-[18px]">
                        quiz
                      </span>
                      <span>
                        Questions suggérées pour{" "}
                        {upcomingAppointment?.doctorName || "le Dr. Martin"}
                      </span>
                    </div>
                    <div className="space-y-2 text-[14px] text-on-surface">
                      {aiSummary.suggestedQuestions.map((question, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2 rounded-lg bg-surface-container-low"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <span>« {question} »</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Share Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyNotes}
                      className="flex-1 h-12 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[12px] font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform px-4"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {copied ? "check" : "content_copy"}
                      </span>
                      <span>
                        {copied
                          ? "Notes copiées dans le presse-papier ! ✨"
                          : "Copier ou Partager les notes au véto"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEmailNotes}
                      aria-label="Envoyer par email"
                      className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface active:scale-95 transition-transform shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        forward_to_inbox
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column on Desktop: Appointments + History + Stress Tip */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Upcoming Appointment */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[22px]">
                  calendar_today
                </span>
                <h2 className="text-[20px] leading-7 text-on-surface font-bold">
                  Prochain rendez-vous
                </h2>
              </div>
              {upcomingAppointment && (
                <span className="text-[11px] text-tertiary bg-tertiary-fixed/60 px-2.5 py-0.5 rounded-full font-semibold">
                  {formatDaysUntil(upcomingAppointment.dateIso)}
                </span>
              )}
            </div>

            {upcomingAppointment ? (
              <article className="bg-surface-container-lowest rounded-xl p-4 shadow-[0_4px_16px_-2px_rgba(44,48,46,0.05)] space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-semibold mb-1">
                      {upcomingAppointment.category}
                    </span>
                    <h3 className="text-[18px] leading-6 text-on-surface font-bold">
                      {upcomingAppointment.title}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary flex-shrink-0">
                    <span className="material-symbols-outlined text-[22px]">
                      vaccines
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-tertiary">
                      schedule
                    </span>
                    <span className="text-[16px] font-semibold">
                      {formatFullFrenchDateTime(upcomingAppointment.dateIso)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-on-surface-variant text-[14px]">
                    <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">
                      location_on
                    </span>
                    <div>
                      <span className="font-medium text-on-surface">
                        {upcomingAppointment.clinicName}
                      </span>
                      <p className="text-[12px] font-semibold">
                        {upcomingAppointment.doctorName} •{" "}
                        {upcomingAppointment.address}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Mini-map location card */}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${upcomingAppointment.clinicName} ${upcomingAppointment.address}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full h-24 rounded-lg bg-surface-container overflow-hidden relative shadow-inner group"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-tertiary-fixed/40 via-surface-container to-primary-fixed/30 flex items-center justify-center">
                    <div className="bg-surface-container-lowest px-3 py-1.5 rounded-full shadow-md flex items-center gap-2 group-hover:scale-105 transition-transform">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                      <span className="text-[11px] font-bold text-on-surface">
                        {upcomingAppointment.doctorName} • À 850m du domicile
                      </span>
                    </div>
                  </div>
                </a>

                {/* Reminder status toggle */}
                <div className="bg-secondary-fixed/30 rounded-xl p-3 flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[16px]">
                      sync_saved_locally
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-secondary tracking-wide uppercase">
                        Rappel automatique
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateAppointment(upcomingAppointment.id, {
                            reminderEnabled:
                              !upcomingAppointment.reminderEnabled,
                          })
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded transition-colors ${
                          upcomingAppointment.reminderEnabled
                            ? "text-tertiary bg-tertiary-fixed"
                            : "text-on-surface-variant bg-surface-container-high"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            upcomingAppointment.reminderEnabled
                              ? "bg-tertiary"
                              : "bg-outline"
                          }`}
                        />
                        <span>
                          {upcomingAppointment.reminderEnabled
                            ? "Activé (48h avant)"
                            : "Désactivé"}
                        </span>
                      </button>
                    </div>
                    <p className="text-[13px] text-on-surface mt-1">
                      🔔 Rappel programmé à 09h00 pour prévenir les co-parents.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditApptModal(upcomingAppointment)}
                    className="h-11 rounded-full bg-surface-container text-on-surface text-[12px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      edit_calendar
                    </span>
                    <span>Modifier le RDV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAppointmentIcs(upcomingAppointment)}
                    className="h-11 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      event_available
                    </span>
                    <span>Ajouter à l'agenda</span>
                  </button>
                </div>
              </article>
            ) : (
              <div className="bg-surface-container-lowest rounded-xl p-5 text-center shadow-sm">
                <p className="text-sm text-on-surface-variant">
                  Aucun rendez-vous planifié pour le moment.
                </p>
              </div>
            )}
          </section>

          {/* Past Consultations History */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-outline text-[22px]">
                  history
                </span>
                <h2 className="text-[20px] leading-7 text-on-surface font-bold">
                  Historique des consultations
                </h2>
              </div>
              {pastAppointments.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="text-[11px] text-primary font-bold min-h-[36px] px-1 hover:underline"
                >
                  {showAllHistory
                    ? "Réduire"
                    : `Voir tout (${pastAppointments.length})`}
                </button>
              )}
            </div>

            <div className="space-y-3">
              {visibleHistory.map((appt) => (
                <div
                  key={appt.id}
                  className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-semibold text-on-surface-variant">
                        {formatFrenchDateOnly(appt.dateIso)}
                      </span>
                      <h3 className="text-[17px] leading-6 text-on-surface font-semibold">
                        {appt.title}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-bold tabular-nums flex-shrink-0">
                      <span className="material-symbols-outlined text-[14px]">
                        scale
                      </span>
                      {appt.weightKg.toFixed(1).replace(".", ",")} kg
                    </span>
                  </div>

                  <p className="text-[14px] text-on-surface-variant">
                    {appt.summary}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-on-surface-variant">
                    <div className="flex items-center gap-1.5">
                      <ResilientImage
                        src={STITCH_IMAGES.drMartin}
                        alt={appt.doctorName}
                        className="w-5 h-5 rounded-full object-cover"
                        fallbackLabel="DM"
                      />
                      <span>{appt.doctorName} • Compte-rendu validé</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrescriptionAppt(appt)}
                      className="text-primary font-bold flex items-center gap-0.5 active:scale-95 min-h-[36px] px-1"
                    >
                      <span>Ordonnance</span>
                      <span className="material-symbols-outlined text-[14px]">
                        download
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Anti-stress Tip */}
          <section className="rounded-xl bg-tertiary-fixed/30 p-4 flex items-center gap-3.5 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                luggage
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[17px] leading-6 text-on-surface font-semibold">
                Astuce anti-stress {household.petName}
              </h3>
              <p className="text-[14px] text-on-surface-variant">
                Déposer sa couverture préférée dans la boîte de transport 30 min
                avant le départ avec un spray d'herbe aux chats.
              </p>
            </div>
          </section>

          {/* New Vet Appointment CTA */}
          <div>
            <button
              type="button"
              onClick={openCreateApptModal}
              className="w-full h-[52px] rounded-full bg-tertiary hover:bg-tertiary-container text-on-tertiary text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(68,98,85,0.25)] active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">add</span>
              <span>Nouveau rendez-vous vétérinaire</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Appointment Modal */}
      {apptModalMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-on-surface">
                {apptModalMode === "edit"
                  ? "Modifier le rendez-vous"
                  : "Nouveau rendez-vous vétérinaire"}
              </h3>
              <button
                type="button"
                onClick={() => setApptModalMode(null)}
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  Motif / Titre
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    Clinique
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={formClinic}
                    onChange={(e) => setFormClinic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    Vétérinaire
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={formDoctor}
                    onChange={(e) => setFormDoctor(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  Date et heure
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formDateLocal}
                  onChange={(e) => setFormDateLocal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  Notes pour la visite
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25 resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 py-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formReminder}
                  onChange={(e) => setFormReminder(e.target.checked)}
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-[13px] text-on-surface">
                  Activer le rappel foyer 48h avant le rendez-vous
                </span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApptModalMode(null)}
                  className="flex-1 h-11 rounded-full bg-surface-container text-on-surface font-semibold text-[14px]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingAppt}
                  className="flex-1 h-11 rounded-full bg-primary text-on-primary font-bold text-[14px]"
                >
                  {savingAppt ? "Sauvegarde..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ordonnance / Summary Modal */}
      {prescriptionAppt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Compte-rendu &amp; Ordonnance
                </span>
                <h3 className="text-[18px] font-bold text-on-surface">
                  {prescriptionAppt.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrescriptionAppt(null)}
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <div className="rounded-xl bg-surface-container-low p-4 space-y-2 text-[14px]">
              <p>
                <strong>Date :</strong>{" "}
                {formatFrenchDateOnly(prescriptionAppt.dateIso)}
              </p>
              <p>
                <strong>Praticien :</strong> {prescriptionAppt.doctorName} —{" "}
                {prescriptionAppt.clinicName}
              </p>
              <p>
                <strong>Poids relevé :</strong>{" "}
                {prescriptionAppt.weightKg.toFixed(2).replace(".", ",")} kg
              </p>
              <p className="pt-1 text-on-surface-variant">
                {prescriptionAppt.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPrescriptionAppt(null)}
              className="w-full h-11 rounded-full bg-primary text-on-primary font-bold text-[14px]"
            >
              Fermer la fiche
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
