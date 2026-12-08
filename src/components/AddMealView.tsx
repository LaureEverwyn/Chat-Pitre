import { FormEvent, useMemo, useState } from "react";
import {
  AppetiteType,
  HouseholdProfile,
  MealEntry,
  MealType,
  STITCH_IMAGES,
} from "../types";
import { ResilientImage } from "./ResilientImage";

interface AddMealViewProps {
  household: HouseholdProfile;
  activeCaregiver: string;
  isCloudSynced: boolean;
  onAddMeal: (meal: Omit<MealEntry, "id" | "authorId">) => Promise<void>;
  onDoneNavigate: () => void;
}

const MEAL_OPTIONS: {
  type: MealType;
  title: string;
  badge: string;
  badgeClass: string;
  subtitle: string;
  defaultTitle: string;
  defaultGrams: number;
  icon: string;
  iconBoxClass: string;
}[] = [
  {
    type: "croquettes",
    title: "Croquettes",
    badge: "Matin",
    badgeClass: "bg-surface-container-high text-on-surface-variant",
    subtitle: "Croquettes digestion douce",
    defaultTitle: "Croquettes saumon",
    defaultGrams: 40,
    icon: "grain",
    iconBoxClass: "bg-secondary-fixed text-on-secondary-fixed",
  },
  {
    type: "patee",
    title: "Pâtée humide",
    badge: "Hydratation +",
    badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed font-bold",
    subtitle: "Sachet fraîcheur saumon & légumes",
    defaultTitle: "Pâtée thon & légumes",
    defaultGrams: 85,
    icon: "soup_kitchen",
    iconBoxClass:
      "bg-primary-container text-on-primary-container shadow-[0_2px_8px_rgba(190,84,60,0.25)]",
  },
  {
    type: "friandise",
    title: "Friandise",
    badge: "Plaisir",
    badgeClass: "bg-surface-container-high text-on-surface-variant",
    subtitle: "Bâtonnet herbe aux chats / canard",
    defaultTitle: "Friandise au canard",
    defaultGrams: 10,
    icon: "cookie",
    iconBoxClass: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
];

const QUICK_CHIPS = [
  { grams: 85, label: "1 sachet (85g)" },
  { grams: 40, label: "40 g" },
  { grams: 20, label: "Demi-portion (20g)" },
  { grams: 5, label: "Friandise (5g)" },
];

const APPETITE_OPTIONS: {
  value: AppetiteType;
  emoji: string;
  label: string;
  defaultNote: string;
}[] = [
  {
    value: "super",
    emoji: "😋",
    label: "Très bon appétit",
    defaultNote: "A tout dévoré avec appétit",
  },
  {
    value: "lent",
    emoji: "🥣",
    label: "A mangé doucement",
    defaultNote: "A mangé tranquillement en plusieurs fois",
  },
  {
    value: "reste",
    emoji: "📉",
    label: "A laissé la moitié",
    defaultNote: "A laissé une partie dans la gamelle",
  },
];

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AddMealView({
  household,
  activeCaregiver,
  isCloudSynced,
  onAddMeal,
  onDoneNavigate,
}: AddMealViewProps) {
  const [selectedGiver, setSelectedGiver] = useState(activeCaregiver);
  const [customGiverMode, setCustomGiverMode] = useState(false);
  const [customGiverName, setCustomGiverName] = useState("");
  const [mealType, setMealType] = useState<MealType>("patee");
  const [grams, setGrams] = useState<number>(85);
  const [appetite, setAppetite] = useState<AppetiteType>("super");
  const [note, setNote] = useState("");
  const [editingTime, setEditingTime] = useState(false);
  const [fedAtLocal, setFedAtLocal] = useState<string>(() =>
    toLocalDateTimeInput(new Date())
  );
  const [submitting, setSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const descriptor = useMemo(() => {
    if (grams >= 80) return "1 sachet entier (repas complet)";
    if (grams >= 40) return "Demi-portion équilibrée";
    if (grams > 10) return "Petite collation légère";
    return "Mini-récompense";
  }, [grams]);

  const timestampDisplay = useMemo(() => {
    const parsed = new Date(fedAtLocal);
    if (Number.isNaN(parsed.getTime())) return "Aujourd'hui";
    const now = new Date();
    const isToday =
      parsed.getFullYear() === now.getFullYear() &&
      parsed.getMonth() === now.getMonth() &&
      parsed.getDate() === now.getDate();
    const timeStr = parsed.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    if (isToday) return `Aujourd'hui à ${timeStr}`;
    return `${parsed.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    })} à ${timeStr}`;
  }, [fedAtLocal]);

  function handleSelectMealType(nextType: MealType) {
    setMealType(nextType);
    const found = MEAL_OPTIONS.find((o) => o.type === nextType);
    if (found) {
      setGrams(found.defaultGrams);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      const option = MEAL_OPTIONS.find((o) => o.type === mealType)!;
      const appetiteItem = APPETITE_OPTIONS.find((a) => a.value === appetite)!;
      const finalGiver = customGiverMode
        ? customGiverName.trim() || "Invité"
        : selectedGiver;
      const parsedDate = new Date(fedAtLocal);
      const fedAtIso = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      await onAddMeal({
        caregiverName: finalGiver,
        mealType,
        title: option.defaultTitle,
        grams,
        appetite,
        note: note.trim() || appetiteItem.defaultNote,
        fedAtIso,
      });

      setShowToast(true);
      setNote("");
      setTimeout(() => {
        setShowToast(false);
        onDoneNavigate();
      }, 1400);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col px-4 sm:px-5 lg:px-8 pb-10">
      <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
        {/* Gamified Flynn Waiting State */}
        <section className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low shadow-sm relative overflow-hidden">
          <div className="relative flex-shrink-0">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-primary-fixed flex items-center justify-center shadow-[0_4px_12px_rgba(158,60,38,0.15)]">
              <ResilientImage
                src={STITCH_IMAGES.flynnWaiting}
                alt={`${household.petName} qui attend son repas`}
                className="w-full h-full object-cover"
                fallbackIcon="pets"
              />
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined material-symbols-filled text-[16px]">
                restaurant
              </span>
            </div>
          </div>
          <div className="flex flex-col min-w-0 pr-2">
            <div className="flex items-center gap-1.5 mb-0.5">
              <h1 className="text-[20px] leading-7 font-bold text-on-surface">
                Nourrir {household.petName}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
                Miam !
              </span>
            </div>
            <p className="text-[14px] leading-snug text-on-surface-variant">
              Enregistrez le repas pour prévenir le reste de la maison et éviter
              les doubles portions !
            </p>
          </div>
          <div className="absolute top-2 right-2 text-primary/10 select-none pointer-events-none">
            <span className="material-symbols-outlined text-[44px]">pets</span>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Caregiver Selector */}
          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-[14px] leading-[18px] font-bold text-on-surface mb-1.5 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]">
                person
              </span>
              <span>Qui donne à manger ?</span>
            </legend>
            <div
              role="radiogroup"
              aria-label="Soigneur"
              className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            >
              {household.caregivers.map((giver, idx) => {
                const isActive = !customGiverMode && selectedGiver === giver;
                return (
                  <button
                    key={giver}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => {
                      setCustomGiverMode(false);
                      setSelectedGiver(giver);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] font-semibold active:scale-95 transition-all min-h-[44px] flex-shrink-0 ${
                      isActive
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
                    }`}
                  >
                    {idx === 0 ? (
                      <ResilientImage
                        src={STITCH_IMAGES.laureAvatar}
                        alt={giver}
                        className="w-6 h-6 rounded-full object-cover ring-2 ring-on-primary/30"
                        fallbackLabel={giver.charAt(0).toUpperCase()}
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center text-[11px] font-bold">
                        {giver.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span>{giver}</span>
                    {isActive && (
                      <span className="material-symbols-outlined material-symbols-filled text-[16px]">
                        check
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                role="radio"
                aria-checked={customGiverMode}
                onClick={() => setCustomGiverMode(true)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-[12px] font-semibold active:scale-95 transition-all min-h-[44px] flex-shrink-0 ${
                  customGiverMode
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  add
                </span>
                <span>Autre...</span>
              </button>
            </div>

            {customGiverMode && (
              <input
                type="text"
                maxLength={40}
                value={customGiverName}
                onChange={(e) => setCustomGiverName(e.target.value)}
                placeholder="Prénom de la personne (ex: Mamie, Cat-sitter...)"
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest text-on-surface text-[14px] shadow-sm outline-none focus:ring-2 focus:ring-primary/25"
              />
            )}
          </fieldset>

          {/* Meal Type Bento */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[14px] font-bold text-on-surface mb-1 flex items-center justify-between w-full">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  set_meal
                </span>
                <span>Type de repas</span>
              </span>
              <span className="text-[11px] text-tertiary flex items-center gap-1 font-semibold">
                <span className="w-2 h-2 rounded-full bg-tertiary inline-block" />
                Recommandé ce midi
              </span>
            </legend>

            <div
              role="radiogroup"
              aria-label="Type de repas"
              className="grid grid-cols-1 gap-2.5"
            >
              {MEAL_OPTIONS.map((opt) => {
                const isSelected = mealType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectMealType(opt.type)}
                    className={`p-3.5 rounded-xl shadow-sm flex items-center justify-between text-left active:scale-[0.99] transition-all ${
                      isSelected
                        ? "bg-primary-fixed/45"
                        : "bg-surface-container-lowest hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${opt.iconBoxClass}`}
                      >
                        <span
                          className={`material-symbols-outlined text-[26px] ${
                            isSelected ? "material-symbols-filled" : ""
                          }`}
                        >
                          {opt.icon}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-[17px] leading-6 font-semibold text-on-surface">
                            {opt.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] ${opt.badgeClass}`}
                          >
                            {opt.badge}
                          </span>
                        </div>
                        <span className="text-[14px] text-on-surface-variant">
                          {opt.subtitle}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-transparent"
                      }`}
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                        check
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Quantity Stepper & Presets */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="portion-input"
                className="text-[14px] font-bold text-on-surface flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-primary text-[20px]">
                  scale
                </span>
                <span>Quantité servie</span>
              </label>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                Portion standard : 1 sachet
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <button
                type="button"
                aria-label="Diminuer la quantité"
                onClick={() => setGrams((g) => Math.max(5, g - 5))}
                className="w-12 h-12 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center active:scale-90 transition-transform"
              >
                <span className="material-symbols-outlined text-[22px]">
                  remove
                </span>
              </button>

              <div className="flex flex-col items-center">
                <div className="flex items-baseline gap-1">
                  <input
                    id="portion-input"
                    type="text"
                    readOnly
                    value={grams}
                    className="w-16 text-center text-[34px] leading-[42px] text-primary font-extrabold bg-transparent outline-none tabular-nums"
                  />
                  <span className="text-[18px] font-semibold text-on-surface-variant">
                    g
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-tertiary">
                  {descriptor}
                </span>
              </div>

              <button
                type="button"
                aria-label="Augmenter la quantité"
                onClick={() => setGrams((g) => Math.min(250, g + 5))}
                className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center active:scale-90 transition-transform"
              >
                <span className="material-symbols-outlined text-[22px]">
                  add
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar">
              {QUICK_CHIPS.map((chip) => {
                const active = grams === chip.grams;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setGrams(chip.grams)}
                    className={`px-3.5 py-2 rounded-full text-[12px] font-semibold active:scale-95 transition-transform flex-shrink-0 min-h-[40px] ${
                      active
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="flex flex-col gap-2">
            <div className="text-[14px] font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]">
                schedule
              </span>
              <span>Date &amp; Heure</span>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                      done_all
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[16px] text-on-surface font-semibold tabular-nums">
                        {timestampDisplay}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-[11px] font-bold">
                        Précis
                      </span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant truncate">
                      Horodatage précis pour synchronisation foyer
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingTime((v) => !v)}
                  className="px-3 py-2 rounded-lg bg-surface-container text-primary text-[12px] font-semibold active:scale-95 transition-transform flex items-center gap-1 min-h-[40px] flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    edit
                  </span>
                  <span>{editingTime ? "Valider" : "Modifier"}</span>
                </button>
              </div>

              {editingTime && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="datetime-local"
                    value={fedAtLocal}
                    onChange={(e) => setFedAtLocal(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFedAtLocal(toLocalDateTimeInput(new Date()))
                    }
                    className="px-3 py-2 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed text-[12px] font-semibold whitespace-nowrap"
                  >
                    Maintenant
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Appetite & Notes */}
          <div className="flex flex-col gap-2">
            <div className="text-[14px] font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]">
                sentiment_satisfied
              </span>
              <span>Appétit &amp; Humeur</span>
            </div>

            <div
              role="group"
              aria-label="Observations sur l'appétit"
              className="flex flex-wrap gap-2"
            >
              {APPETITE_OPTIONS.map((opt) => {
                const active = appetite === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAppetite(opt.value)}
                    className={`px-3.5 py-2 rounded-full text-[12px] font-semibold active:scale-95 transition-all flex items-center gap-1.5 min-h-[40px] ${
                      active
                        ? "bg-secondary-fixed text-on-secondary-fixed shadow-sm"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    <span>{opt.emoji}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-1 relative">
              <textarea
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ajouter une note facultative (ex: a bu son eau fraîche, médicament bien pris...)"
                className="w-full p-3 rounded-xl bg-surface-container-lowest text-on-surface text-[14px] placeholder:text-outline outline-none shadow-sm focus:ring-2 focus:ring-primary/20 transition-all resize-none"
              />
              <div className="absolute bottom-3 right-3 text-outline-variant pointer-events-none">
                <span className="material-symbols-outlined text-[18px]">
                  edit_note
                </span>
              </div>
            </div>
          </div>

          {/* Live Synced Status Card */}
          <div className="p-3 rounded-xl bg-tertiary-fixed/30 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[18px]">
                sync
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] text-on-tertiary-fixed font-bold flex items-center gap-1">
                {isCloudSynced
                  ? "Cloud Live Sync activé"
                  : "Synchronisation foyer prête"}
              </span>
              <span className="text-[11px] text-on-tertiary-fixed-variant truncate">
                Mise à jour instantanée du tableau de bord de la maison
              </span>
            </div>
          </div>

          {/* Sticky Submit CTA */}
          <div className="sticky bottom-20 lg:bottom-4 w-full pt-1 z-30">
            <div className="flex flex-col gap-2 p-2 rounded-2xl bg-surface/92 backdrop-blur-md shadow-[0_8px_24px_rgba(44,48,46,0.12)]">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-full bg-primary hover:bg-primary-container text-on-primary text-[18px] font-bold flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(158,60,38,0.35)] active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined material-symbols-filled text-[24px]">
                  check_circle
                </span>
                <span>
                  {submitting ? "Enregistrement..." : "Enregistrer le repas"}
                </span>
              </button>
              <div className="flex items-center justify-center gap-1.5 text-center px-2 py-0.5">
                <span className="material-symbols-outlined text-tertiary text-[16px]">
                  notifications_active
                </span>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Une alerte préviendra les colocs pour ne pas le nourrir deux
                  fois !
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Success Toast */}
      <div
        aria-live="polite"
        className={`fixed inset-x-4 sm:left-auto sm:right-6 sm:w-96 top-20 z-50 p-4 rounded-2xl bg-inverse-surface text-inverse-on-surface shadow-2xl flex items-center gap-3 transition-all duration-300 ${
          showToast
            ? "translate-y-0 opacity-100"
            : "-translate-y-12 opacity-0 pointer-events-none"
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined material-symbols-filled text-[22px]">
            pets
          </span>
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[14px] font-bold text-white">
            Repas validé pour {household.petName} !
          </span>
          <span className="text-[11px] text-surface-dim truncate">
            Enregistré dans le carnet du foyer à l'instant.
          </span>
        </div>
        <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">
          celebration
        </span>
      </div>
    </div>
  );
}
