import { FormEvent, useState } from "react";
import { User } from "firebase/auth";
import { HouseholdProfile, STITCH_IMAGES } from "../types";
import { ResilientImage } from "./ResilientImage";

interface HouseholdAccountModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  household: HouseholdProfile;
  activeCaregiver: string;
  onSelectCaregiver: (name: string) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateHousehold: (updates: Partial<HouseholdProfile>) => Promise<void>;
  authError: string | null;
}

export function HouseholdAccountModal({
  open,
  onClose,
  user,
  household,
  activeCaregiver,
  onSelectCaregiver,
  onSignInGoogle,
  onSignOut,
  onUpdateHousehold,
  authError,
}: HouseholdAccountModalProps) {
  const [petWeightInput, setPetWeightInput] = useState(
    String(household.petWeightKg)
  );
  const [householdNameInput, setHouseholdNameInput] = useState(household.name);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const parsedWeight = parseFloat(petWeightInput.replace(",", "."));
      await onUpdateHousehold({
        name: householdNameInput.trim() || household.name,
        petWeightKg:
          !Number.isNaN(parsedWeight) && parsedWeight >= 0.5 && parsedWeight <= 25
            ? parsedWeight
            : household.petWeightKg,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ResilientImage
              src={user?.photoURL || STITCH_IMAGES.laureAvatar}
              alt={user?.displayName || activeCaregiver}
              className="w-11 h-11 rounded-full object-cover"
              fallbackLabel={activeCaregiver.charAt(0).toUpperCase()}
            />
            <div>
              <h2 className="text-[18px] font-bold text-on-surface">
                Foyer &amp; Synchronisation
              </h2>
              <p className="text-[12px] text-on-surface-variant">
                {user
                  ? `Connecté : ${user.email}`
                  : "Mode foyer local · Connectez Google pour la synchro cloud"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Cloud Sync / Auth Box */}
        <div className="rounded-xl bg-tertiary-fixed/35 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-on-tertiary-fixed flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-tertiary">
                {user ? "cloud_done" : "cloud_sync"}
              </span>
              {user
                ? "Synchronisation Firestore active"
                : "Activer la sauvegarde Cloud"}
            </span>
          </div>
          {authError && (
            <p className="text-[12px] text-error font-medium">{authError}</p>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="w-full h-10 rounded-full bg-surface-container-lowest text-on-surface font-semibold text-[13px] shadow-sm active:scale-95 transition-transform"
            >
              Se déconnecter de Google
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="w-full h-11 rounded-full bg-tertiary text-on-tertiary font-bold text-[13px] shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">
                login
              </span>
              <span>Continuer avec Google</span>
            </button>
          )}
        </div>

        {/* Active Caregiver Switcher */}
        <div className="space-y-2">
          <span className="text-[13px] font-bold text-on-surface">
            Soigneur actif sur cet appareil
          </span>
          <div className="flex flex-wrap gap-2">
            {household.caregivers.map((person) => {
              const isSelected = activeCaregiver === person;
              return (
                <button
                  key={person}
                  type="button"
                  onClick={() => onSelectCaregiver(person)}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all min-h-[40px] ${
                    isSelected
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {person}
                </button>
              );
            })}
          </div>
        </div>

        {/* Flynn Quick Settings */}
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
              Nom du foyer
            </label>
            <input
              type="text"
              maxLength={80}
              value={householdNameInput}
              onChange={(e) => setHouseholdNameInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
              Poids actuel de {household.petName} (kg)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.5"
              max="25"
              value={petWeightInput}
              onChange={(e) => setPetWeightInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] outline-none focus:ring-2 focus:ring-primary/25 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-full bg-primary text-on-primary font-bold text-[14px] active:scale-95 transition-transform"
          >
            {saving ? "Enregistrement..." : "Mettre à jour le profil"}
          </button>
        </form>
      </div>
    </div>
  );
}
