import { useMemo, useState } from "react";
import { AddMealView } from "./components/AddMealView";
import { BottomNav } from "./components/BottomNav";
import { DashboardView } from "./components/DashboardView";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { HouseholdAccountModal } from "./components/HouseholdAccountModal";
import { VetAiView } from "./components/VetAiView";
import { useHouseholdData } from "./hooks/useHouseholdData";
import { TabKey } from "./types";
import { formatNextMealWindow } from "./utils/formatters";

function ChatPitreApp() {
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const {
    user,
    authError,
    isCloudSynced,
    household,
    meals,
    appointments,
    activeCaregiver,
    setActiveCaregiver,
    signInWithGoogle,
    signOutUser,
    addMeal,
    quickFeed,
    deleteMeal,
    addAppointment,
    updateAppointment,
    updateHousehold,
  } = useHouseholdData();

  const isSatiated = useMemo(() => {
    const sorted = [...meals].sort(
      (a, b) =>
        new Date(b.fedAtIso).getTime() - new Date(a.fedAtIso).getTime()
    );
    if (!sorted[0]) return false;
    return formatNextMealWindow(sorted[0].fedAtIso).isSatiated;
  }, [meals]);

  function handleSelectTab(tab: TabKey) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface antialiased">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        petName={household.petName}
        isSatiated={isSatiated}
        userPhotoUrl={user?.photoURL}
        userDisplayName={user?.displayName || activeCaregiver}
        isCloudSynced={isCloudSynced}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto pt-20 pb-24 lg:pb-10">
        {activeTab === "dashboard" && (
          <DashboardView
            household={household}
            meals={meals}
            appointments={appointments}
            activeCaregiver={activeCaregiver}
            isCloudSynced={isCloudSynced}
            onQuickFeed={quickFeed}
            onDeleteMeal={deleteMeal}
            onNavigate={handleSelectTab}
            onOpenAccount={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === "add-meal" && (
          <AddMealView
            household={household}
            activeCaregiver={activeCaregiver}
            isCloudSynced={isCloudSynced}
            onAddMeal={addMeal}
            onDoneNavigate={() => handleSelectTab("dashboard")}
          />
        )}

        {activeTab === "vet-ai" && (
          <VetAiView
            household={household}
            meals={meals}
            appointments={appointments}
            isCloudSynced={isCloudSynced}
            onAddAppointment={addAppointment}
            onUpdateAppointment={updateAppointment}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <HouseholdAccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        user={user}
        household={household}
        activeCaregiver={activeCaregiver}
        onSelectCaregiver={setActiveCaregiver}
        onSignInGoogle={signInWithGoogle}
        onSignOut={signOutUser}
        onUpdateHousehold={updateHousehold}
        authError={authError}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ChatPitreApp />
    </ErrorBoundary>
  );
}
