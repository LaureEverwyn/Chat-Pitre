import { STITCH_IMAGES, TabKey } from "../types";
import { ResilientImage } from "./ResilientImage";

interface HeaderProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  petName: string;
  isSatiated: boolean;
  userPhotoUrl?: string | null;
  userDisplayName: string;
  isCloudSynced: boolean;
  onOpenAccount: () => void;
}

const SUBTITLES: Record<TabKey, string> = {
  dashboard: "Tableau De Bord",
  "add-meal": "Ajouter Un Repas",
  "vet-ai": "Vétérinaire & IA",
};

export function Header({
  activeTab,
  onSelectTab,
  petName,
  isSatiated,
  userPhotoUrl,
  userDisplayName,
  isCloudSynced,
  onOpenAccount,
}: HeaderProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-surface/88 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe">
      <div className="max-w-6xl mx-auto h-16 px-4 lg:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectTab("dashboard")}
          className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-primary rounded-xl"
        >
          <ResilientImage
            src={STITCH_IMAGES.logo}
            alt="Logo Chat'Pitre"
            className="h-8 w-8 rounded-lg object-contain flex-shrink-0"
            fallbackIcon="pets"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[18px] leading-6 text-on-surface font-bold tracking-tight truncate">
                Chat'Pitre
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[11px] leading-[14px] font-semibold whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                <span>
                  {petName} {isSatiated ? "heureux" : "a faim"}
                </span>
              </span>
            </div>
            <span className="text-[11px] leading-[14px] tracking-[0.03em] font-semibold text-on-surface-variant truncate lg:hidden">
              {SUBTITLES[activeTab]}
            </span>
          </div>
        </button>

        {/* Desktop inline navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden lg:flex items-center gap-2 bg-surface-container-low p-1 rounded-full"
        >
          <button
            type="button"
            onClick={() => onSelectTab("dashboard")}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === "dashboard"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">pets</span>
            <span>Tableau</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("add-meal")}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === "add-meal"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              lunch_dining
            </span>
            <span>Ajouter un repas</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("vet-ai")}
            className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === "vet-ai"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              stethoscope
            </span>
            <span>Santé &amp; IA</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={`Profil de ${userDisplayName}`}
            className="min-w-[44px] h-11 px-1.5 flex items-center gap-2 rounded-full hover:bg-surface-container-low active:scale-95 transition-all"
          >
            <span className="hidden sm:inline text-[12px] font-semibold text-on-surface-variant">
              {isCloudSynced ? userDisplayName : "Foyer"}
            </span>
            <ResilientImage
              src={userPhotoUrl || STITCH_IMAGES.laureAvatar}
              alt={`Profil de ${userDisplayName}`}
              className="w-8 h-8 rounded-full object-cover shadow-[0_2px_6px_-1px_rgba(224,109,83,0.12)]"
              fallbackLabel={userDisplayName.charAt(0).toUpperCase()}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
