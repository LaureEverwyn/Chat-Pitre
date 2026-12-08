import { useMemo, useState } from "react";
import {
  HouseholdProfile,
  MealEntry,
  STITCH_IMAGES,
  TabKey,
  VetAppointment,
} from "../types";
import {
  formatDaysUntil,
  formatNextMealWindow,
  formatRelativeDayTime,
  formatShortWeekdayTime,
  formatTimeAgo,
} from "../utils/formatters";
import { ResilientImage } from "./ResilientImage";

interface DashboardViewProps {
  household: HouseholdProfile;
  meals: MealEntry[];
  appointments: VetAppointment[];
  activeCaregiver: string;
  isCloudSynced: boolean;
  onQuickFeed: () => Promise<void>;
  onDeleteMeal: (mealId: string) => Promise<void>;
  onNavigate: (tab: TabKey) => void;
  onOpenAccount: () => void;
}

export function DashboardView({
  household,
  meals,
  appointments,
  activeCaregiver,
  isCloudSynced,
  onQuickFeed,
  onDeleteMeal,
  onNavigate,
  onOpenAccount,
}: DashboardViewProps) {
  const [quickFedDone, setQuickFedDone] = useState(false);
  const [quickFeeding, setQuickFeeding] = useState(false);
  const [showAllMeals, setShowAllMeals] = useState(false);

  const sortedMeals = useMemo(
    () =>
      [...meals].sort(
        (a, b) =>
          new Date(b.fedAtIso).getTime() - new Date(a.fedAtIso).getTime()
      ),
    [meals]
  );

  const latestMeal = sortedMeals[0] ?? null;
  const visibleMeals = showAllMeals ? sortedMeals : sortedMeals.slice(0, 3);

  const mealStatus = useMemo(() => {
    if (!latestMeal) {
      return {
        isSatiated: false,
        nextHourLabel: "maintenant",
        morningLabel: "Aucun repas enregistré",
      };
    }
    return formatNextMealWindow(latestMeal.fedAtIso);
  }, [latestMeal]);

  const upcomingAppointment = useMemo(() => {
    return (
      [...appointments]
        .filter((a) => a.status === "upcoming")
        .sort(
          (a, b) =>
            new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
        )[0] ?? null
    );
  }, [appointments]);

  const todayGrams = useMemo(() => {
    const now = new Date();
    return sortedMeals
      .filter((m) => {
        const d = new Date(m.fedAtIso);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      })
      .reduce((sum, m) => sum + m.grams, 0);
  }, [sortedMeals]);

  async function handleQuickFeedClick() {
    if (quickFeeding || quickFedDone) return;
    setQuickFeeding(true);
    try {
      await onQuickFeed();
      setQuickFedDone(true);
      setTimeout(() => {
        setQuickFedDone(false);
      }, 2200);
    } finally {
      setQuickFeeding(false);
    }
  }

  function getMealVisual(meal: MealEntry) {
    if (meal.mealType === "patee") {
      return {
        bg: "bg-secondary-fixed text-on-secondary-fixed",
        icon: "ramen_dining",
        emoji: "🐟",
        verb: "Servi par",
      };
    }
    if (meal.mealType === "friandise") {
      return {
        bg: "bg-tertiary-fixed text-on-tertiary-fixed",
        icon: "cookie",
        emoji: "✨",
        verb: "Donné par",
      };
    }
    return {
      bg: "bg-primary-fixed text-primary",
      icon: "dry_cleaning",
      emoji: "🥣",
      verb: "Servi par",
    };
  }

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 px-4 sm:px-5 lg:px-8 pb-10">
      {/* Left Column on Desktop: Flynn Hero + Household */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        {/* Hero Status Card */}
        <section className="relative w-full rounded-2xl bg-surface-container-lowest p-5 shadow-[0_4px_20px_-2px_rgba(44,48,46,0.06),0_2px_8px_-1px_rgba(224,109,83,0.08)] overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-secondary-container/20 pointer-events-none blur-2xl" />
          <span className="material-symbols-outlined material-symbols-filled absolute right-4 top-4 text-[72px] text-tertiary/10 select-none pointer-events-none">
            pets
          </span>

          <div className="flex items-center gap-4 relative z-10">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-full p-1 bg-tertiary-fixed shadow-inner flex items-center justify-center">
                <ResilientImage
                  src={STITCH_IMAGES.flynnDashboard}
                  alt={`${household.petName} allongé paisiblement`}
                  className="w-full h-full object-cover rounded-full shadow-sm"
                  fallbackIcon="pets"
                />
              </div>
              <div
                className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                  mealStatus.isSatiated
                    ? "bg-tertiary-fixed text-on-tertiary-fixed"
                    : "bg-secondary-fixed text-on-secondary-fixed"
                }`}
              >
                <span className="material-symbols-outlined material-symbols-filled text-[14px]">
                  {mealStatus.isSatiated ? "check" : "schedule"}
                </span>
              </div>
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] leading-4 font-bold ${
                    mealStatus.isSatiated
                      ? "bg-tertiary-fixed text-on-tertiary-fixed"
                      : "bg-secondary-fixed text-on-secondary-fixed"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      mealStatus.isSatiated
                        ? "bg-tertiary"
                        : "bg-secondary"
                    }`}
                  />
                  {mealStatus.isSatiated ? "Rassasié" : "Prêt à manger"}
                </span>
                <span className="text-[11px] leading-[14px] font-semibold text-on-surface-variant">
                  {mealStatus.morningLabel}
                </span>
              </div>

              <h1 className="text-[20px] leading-7 text-on-surface font-extrabold tracking-tight mt-1">
                {latestMeal
                  ? `${household.petName} a mangé ${formatTimeAgo(latestMeal.fedAtIso)}`
                  : `${household.petName} attend son repas`}
              </h1>

              {latestMeal ? (
                <p className="text-[14px] leading-5 text-on-surface-variant flex items-center gap-1 truncate mt-0.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">
                    restaurant
                  </span>
                  <span className="truncate">
                    {latestMeal.title} (
                    <span className="tabular-nums">{latestMeal.grams}g</span>) par{" "}
                    <strong className="text-on-surface font-semibold">
                      {latestMeal.caregiverName}
                    </strong>
                  </span>
                </p>
              ) : (
                <p className="text-[14px] leading-5 text-on-surface-variant mt-0.5">
                  Enregistrez son premier repas du jour ci-dessous.
                </p>
              )}
            </div>
          </div>

          {/* Anti-duplicate banner */}
          <div className="mt-4 p-3 rounded-xl bg-surface-container-low flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-secondary-container/40 flex items-center justify-center flex-shrink-0 text-on-secondary-container">
                <span className="material-symbols-outlined text-[18px]">
                  verified
                </span>
              </div>
              <p className="text-[14px] leading-snug text-on-surface-variant">
                {mealStatus.isSatiated ? (
                  <>
                    Ventrou bien plein ! Pas besoin de le resservir avant{" "}
                    <span className="font-semibold text-on-surface tabular-nums">
                      {mealStatus.nextHourLabel}
                    </span>
                    .
                  </>
                ) : (
                  <>
                    Son dernier repas remonte à plus de 5h. C'est le bon moment
                    pour une nouvelle portion !
                  </>
                )}
              </p>
            </div>
            <span className="hidden sm:inline-flex text-[12px] font-bold text-tertiary whitespace-nowrap tabular-nums">
              {todayGrams}g aujourd'hui
            </span>
          </div>

          {/* Quick-feed primary CTA */}
          <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleQuickFeedClick}
              disabled={quickFeeding}
              className={`flex-1 relative overflow-hidden rounded-full py-3.5 px-6 text-on-primary shadow-[0_8px_20px_-2px_rgba(158,60,38,0.35)] active:scale-[0.98] transition-all duration-150 flex items-center justify-between min-h-[56px] ${
                quickFedDone
                  ? "bg-tertiary"
                  : "bg-primary hover:bg-primary-container"
              }`}
            >
              {quickFedDone ? (
                <div className="flex items-center gap-2 mx-auto py-1">
                  <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                    check_circle
                  </span>
                  <span className="text-[14px] font-bold">
                    Repas noté pour {household.petName} ! 🐾
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex flex-col text-left">
                    <span className="text-[14px] leading-[18px] font-bold flex items-center gap-1.5 tracking-tight">
                      <span>✨ {household.petName} a mangé !</span>
                    </span>
                    <span className="text-[11px] leading-[14px] text-primary-fixed opacity-95 font-normal">
                      Enregistrer 45g croquettes par {activeCaregiver}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-on-primary/15 flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-[22px] text-on-primary">
                      {quickFeeding ? "progress_activity" : "add_circle"}
                    </span>
                  </div>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate("add-meal")}
              className="sm:w-auto px-5 py-3 rounded-full bg-surface-container text-on-surface font-semibold text-[13px] hover:bg-surface-container-high active:scale-95 transition-all flex items-center justify-center gap-1.5 min-h-[48px]"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">
                tune
              </span>
              <span>Personnaliser</span>
            </button>
          </div>
        </section>

        {/* Next Vet Appointment Card */}
        {upcomingAppointment && (
          <section className="w-full rounded-2xl bg-surface-container-lowest p-5 shadow-[0_4px_16px_-2px_rgba(44,48,46,0.04)] relative">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                    medical_services
                  </span>
                </div>
                <div>
                  <span className="text-[11px] leading-[14px] uppercase tracking-wider text-primary font-bold">
                    Prochain Rendez-vous
                  </span>
                  <h2 className="text-[18px] leading-6 text-on-surface font-bold">
                    {upcomingAppointment.clinicName}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold shadow-sm whitespace-nowrap">
                {formatDaysUntil(upcomingAppointment.dateIso)}
              </span>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3 mt-2 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-on-surface text-[16px] leading-6 font-medium">
                <span className="material-symbols-outlined text-[18px] text-tertiary">
                  event
                </span>
                <span>{formatShortWeekdayTime(upcomingAppointment.dateIso)}</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant text-[14px] leading-5">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  vaccines
                </span>
                <span>{upcomingAppointment.summary}</span>
              </div>
            </div>

            <div className="mt-3 pt-1 flex items-center justify-between gap-2 text-on-surface-variant">
              <div className="flex items-center gap-1.5 text-[11px] leading-[14px] bg-tertiary-fixed/60 text-on-tertiary-fixed px-2.5 py-1 rounded-full font-semibold">
                <span className="material-symbols-outlined text-[14px]">
                  bolt
                </span>
                <span>
                  {upcomingAppointment.reminderEnabled
                    ? "Rappel programmé (48h avant)"
                    : "Rappel automatique désactivé"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("vet-ai")}
                aria-label="Voir le rendez-vous"
                className="text-primary text-[12px] font-bold flex items-center gap-0.5 hover:underline min-h-[36px] px-2"
              >
                <span>Fiche</span>
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Household Sync Widget */}
        <section
          onClick={onOpenAccount}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenAccount();
            }
          }}
          className="w-full rounded-2xl bg-surface-container-high/60 hover:bg-surface-container-high p-5 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex -space-x-2 overflow-hidden flex-shrink-0">
              <ResilientImage
                src={STITCH_IMAGES.laureHousehold}
                alt="Laure"
                className="inline-block h-8 w-8 rounded-full shadow-sm object-cover ring-2 ring-surface"
                fallbackLabel="L"
              />
              <ResilientImage
                src={STITCH_IMAGES.lucasHousehold}
                alt="Lucas"
                className="inline-block h-8 w-8 rounded-full shadow-sm object-cover ring-2 ring-surface"
                fallbackLabel="L"
                fallbackClassName="bg-tertiary-fixed text-on-tertiary-fixed"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] leading-4 text-on-surface font-bold truncate">
                {household.name}
              </span>
              <span className="text-[11px] leading-[14px] text-tertiary flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                {isCloudSynced
                  ? "Synchronisé via Cloud Firestore"
                  : "Sauvegarde locale · Connecter le cloud"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 text-on-surface-variant bg-surface-container-lowest px-2.5 py-1.5 rounded-full shadow-sm flex-shrink-0">
            <span className="material-symbols-outlined text-[16px] text-tertiary">
              {isCloudSynced ? "cloud_done" : "cloud_sync"}
            </span>
            <span className="text-[11px] font-semibold">
              {isCloudSynced ? "En direct" : "Sync"}
            </span>
          </div>
        </section>
      </div>

      {/* Right Column on Desktop: Recent Meals Timeline */}
      <section className="w-full flex flex-col gap-3 lg:col-span-5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[20px] leading-7 text-on-surface font-bold tracking-tight">
              Repas récents
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-[11px] font-semibold">
              {showAllMeals
                ? `${sortedMeals.length} entrées`
                : "Aujourd'hui & hier"}
            </span>
          </div>
          {sortedMeals.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllMeals((prev) => !prev)}
              className="text-[12px] text-primary font-semibold flex items-center gap-0.5 min-h-[36px] px-1 hover:underline"
            >
              <span>{showAllMeals ? "Réduire" : "Tout voir"}</span>
              <span className="material-symbols-outlined text-[16px]">
                {showAllMeals ? "expand_less" : "chevron_right"}
              </span>
            </button>
          )}
        </div>

        {visibleMeals.length === 0 ? (
          <div className="rounded-2xl bg-surface-container-lowest p-6 text-center shadow-sm space-y-3">
            <p className="text-sm text-on-surface-variant">
              Aucun repas enregistré pour le moment.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("add-meal")}
              className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold"
            >
              Ajouter le premier repas
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {visibleMeals.map((meal) => {
              const visual = getMealVisual(meal);
              return (
                <article
                  key={meal.id}
                  className="w-full rounded-2xl bg-surface-container-lowest p-4 shadow-[0_2px_10px_-1px_rgba(44,48,46,0.03)] flex items-start gap-3.5 relative group"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${visual.bg}`}
                  >
                    <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                      {visual.icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[16px] leading-6 text-on-surface font-bold truncate">
                        {meal.title} •{" "}
                        <span className="tabular-nums">{meal.grams}g</span>
                      </h3>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <time className="text-[11px] leading-[14px] text-on-surface-variant font-semibold tabular-nums">
                          {formatRelativeDayTime(meal.fedAtIso)}
                        </time>
                        <button
                          type="button"
                          onClick={() => void onDeleteMeal(meal.id)}
                          aria-label={`Supprimer ${meal.title}`}
                          className="w-7 h-7 rounded-full text-outline hover:text-error hover:bg-error-container/40 flex items-center justify-center opacity-70 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                    <p className="text-[14px] leading-5 text-on-surface-variant mt-0.5">
                      {visual.verb}{" "}
                      <span className="font-semibold text-on-surface">
                        {meal.caregiverName}
                      </span>
                    </p>
                    {meal.note && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant text-[13px] leading-5">
                        <span>{visual.emoji}</span>
                        <span className="italic text-on-surface">
                          « {meal.note} »
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
