import { TabKey } from "../types";

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigation mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 pb-safe bg-surface/92 backdrop-blur-xl shadow-[0_-4px_20px_rgba(44,48,46,0.06)]"
    >
      <div className="flex items-center justify-around h-[72px] px-2">
        <button
          type="button"
          onClick={() => onSelectTab("dashboard")}
          aria-current={activeTab === "dashboard" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[76px] min-h-[44px] active:scale-95 transition-all ${
            activeTab === "dashboard"
              ? "text-primary font-bold"
              : "text-on-surface-variant font-semibold"
          }`}
        >
          <span
            className={`material-symbols-outlined text-[24px] ${
              activeTab === "dashboard" ? "material-symbols-filled" : ""
            }`}
          >
            pets
          </span>
          <span className="text-[12px] leading-4 tracking-[0.02em]">
            Tableau
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("add-meal")}
          aria-label="Ajouter un repas"
          aria-current={activeTab === "add-meal" ? "page" : undefined}
          className="flex items-center justify-center -mt-6 active:scale-95 transition-transform"
        >
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_20px_-2px_rgba(190,84,60,0.35)] transition-colors ${
              activeTab === "add-meal"
                ? "bg-primary text-on-primary ring-4 ring-primary-fixed"
                : "bg-primary-container text-on-primary-container"
            }`}
          >
            <span className="material-symbols-outlined text-[28px]">
              lunch_dining
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("vet-ai")}
          aria-current={activeTab === "vet-ai" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[76px] min-h-[44px] active:scale-95 transition-all ${
            activeTab === "vet-ai"
              ? "text-primary font-bold"
              : "text-on-surface-variant font-semibold"
          }`}
        >
          <span
            className={`material-symbols-outlined text-[24px] ${
              activeTab === "vet-ai" ? "material-symbols-filled" : ""
            }`}
          >
            stethoscope
          </span>
          <span className="text-[12px] leading-4 tracking-[0.02em]">
            Santé &amp; IA
          </span>
        </button>
      </div>
    </nav>
  );
}
