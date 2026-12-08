import { useCallback, useEffect, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import {
  DEFAULT_HOUSEHOLD,
  createSeedAppointments,
  createSeedMeals,
} from "../data/seedData";
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from "../lib/firebase";
import { HouseholdProfile, MealEntry, VetAppointment } from "../types";

const LOCAL_STORAGE_KEY = "chatpitre_household_v1";

interface LocalSnapshot {
  household: HouseholdProfile;
  meals: MealEntry[];
  appointments: VetAppointment[];
  activeCaregiver: string;
}

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
      if (parsed.household && Array.isArray(parsed.meals) && Array.isArray(parsed.appointments)) {
        return {
          household: parsed.household,
          meals: parsed.meals,
          appointments: parsed.appointments,
          activeCaregiver: parsed.activeCaregiver || "Laure",
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    household: DEFAULT_HOUSEHOLD,
    meals: createSeedMeals(),
    appointments: createSeedAppointments(),
    activeCaregiver: "Laure",
  };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
}

export function useHouseholdData() {
  const [initial] = useState<LocalSnapshot>(() => loadLocalSnapshot());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudHouseholdId, setCloudHouseholdId] = useState<string | null>(null);

  const [household, setHousehold] = useState<HouseholdProfile>(
    initial.household
  );
  const [meals, setMeals] = useState<MealEntry[]>(initial.meals);
  const [appointments, setAppointments] = useState<VetAppointment[]>(
    initial.appointments
  );
  const [activeCaregiver, setActiveCaregiver] = useState<string>(
    initial.activeCaregiver
  );

  // Persist local mode changes
  useEffect(() => {
    if (user && cloudHouseholdId) return;
    try {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({
          household,
          meals,
          appointments,
          activeCaregiver,
        })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [household, meals, appointments, activeCaregiver, user, cloudHouseholdId]);

  const ensureUserWorkspace = useCallback(
    async (firebaseUser: User) => {
      const uid = sanitizeId(firebaseUser.uid);
      const profilePath = `users/${uid}/private`;
      try {
        const profileRef = doc(db, profilePath, "profile");
        const profileSnap = await getDoc(profileRef);
        if (profileSnap.exists()) {
          const data = profileSnap.data();
          if (typeof data.activeHouseholdId === "string") {
            setCloudHouseholdId(data.activeHouseholdId);
            return;
          }
        }

        const newHouseholdId = sanitizeId(`household_${uid}`);
        const batch = writeBatch(db);
        const householdRef = doc(db, "households", newHouseholdId);
        const memberRef = doc(
          db,
          "households",
          newHouseholdId,
          "members",
          uid
        );

        batch.set(householdRef, {
          ownerId: uid,
          name: household.name.slice(0, 80),
          petName: household.petName.slice(0, 40),
          petAge: household.petAge.slice(0, 30),
          petWeightKg: Math.min(25, Math.max(0.5, Number(household.petWeightKg) || 4.25)),
          caregivers: household.caregivers.slice(0, 6).map((c) => c.slice(0, 40)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(memberRef, {
          uid,
          displayName: (firebaseUser.displayName || "Laure").slice(0, 60),
          role: "owner",
          joinedAt: serverTimestamp(),
        });

        batch.set(profileRef, {
          uid,
          displayName: (firebaseUser.displayName || "Laure").slice(0, 60),
          email: (firebaseUser.email || "").slice(0, 120),
          activeHouseholdId: newHouseholdId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();

        // Seed initial meals & appointments once after household & membership exist
        const seedBatch = writeBatch(db);
        for (const m of meals.slice(0, 6)) {
          const mealRef = doc(
            db,
            "households",
            newHouseholdId,
            "meals",
            sanitizeId(m.id)
          );
          seedBatch.set(mealRef, {
            authorId: uid,
            caregiverName: m.caregiverName.slice(0, 40),
            mealType: m.mealType,
            title: m.title.slice(0, 100),
            grams: Math.min(500, Math.max(1, Number(m.grams) || 45)),
            appetite: m.appetite,
            note: m.note.slice(0, 300),
            fedAtIso: m.fedAtIso.slice(0, 40),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const a of appointments.slice(0, 4)) {
          const apptRef = doc(
            db,
            "households",
            newHouseholdId,
            "appointments",
            sanitizeId(a.id)
          );
          seedBatch.set(apptRef, {
            authorId: uid,
            category: a.category.slice(0, 60),
            title: a.title.slice(0, 120),
            clinicName: a.clinicName.slice(0, 100),
            doctorName: a.doctorName.slice(0, 80),
            address: a.address.slice(0, 160),
            dateIso: a.dateIso.slice(0, 40),
            summary: a.summary.slice(0, 400),
            weightKg: Math.min(25, Math.max(0.5, Number(a.weightKg) || 4.25)),
            status: a.status,
            reminderEnabled: Boolean(a.reminderEnabled),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await seedBatch.commit();
        setCloudHouseholdId(newHouseholdId);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void ensureUserWorkspace(nextUser);
      } else {
        setCloudHouseholdId(null);
      }
    });
    return unsubscribe;
  }, [ensureUserWorkspace]);

  // Firestore real-time listeners when authenticated & household ready
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !cloudHouseholdId) return;

    const householdPath = `households/${cloudHouseholdId}`;
    const unsubHousehold = onSnapshot(
      doc(db, "households", cloudHouseholdId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setHousehold({
            id: snap.id,
            ownerId: String(d.ownerId || uid),
            name: String(d.name || DEFAULT_HOUSEHOLD.name),
            petName: String(d.petName || DEFAULT_HOUSEHOLD.petName),
            petAge: String(d.petAge || DEFAULT_HOUSEHOLD.petAge),
            petWeightKg: Number(d.petWeightKg || 4.25),
            caregivers: Array.isArray(d.caregivers)
              ? d.caregivers.map(String)
              : DEFAULT_HOUSEHOLD.caregivers,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, householdPath);
      }
    );

    const mealsPath = `households/${cloudHouseholdId}/meals`;
    const mealsQuery = query(
      collection(db, "households", cloudHouseholdId, "meals"),
      orderBy("fedAtIso", "desc"),
      limit(50)
    );
    const unsubMeals = onSnapshot(
      mealsQuery,
      (snap) => {
        const nextMeals: MealEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            authorId: String(d.authorId || uid),
            caregiverName: String(d.caregiverName || "Laure"),
            mealType: d.mealType,
            title: String(d.title || "Repas"),
            grams: Number(d.grams || 45),
            appetite: d.appetite,
            note: String(d.note || ""),
            fedAtIso: String(d.fedAtIso || new Date().toISOString()),
          };
        });
        setMeals(nextMeals);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, mealsPath);
      }
    );

    const apptsPath = `households/${cloudHouseholdId}/appointments`;
    const apptsQuery = query(
      collection(db, "households", cloudHouseholdId, "appointments"),
      orderBy("dateIso", "asc"),
      limit(25)
    );
    const unsubAppts = onSnapshot(
      apptsQuery,
      (snap) => {
        const nextAppts: VetAppointment[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            authorId: String(d.authorId || uid),
            category: String(d.category || "Suivi"),
            title: String(d.title || "Consultation"),
            clinicName: String(d.clinicName || "Clinique Vétérinaire"),
            doctorName: String(d.doctorName || "Dr. Martin"),
            address: String(d.address || ""),
            dateIso: String(d.dateIso || new Date().toISOString()),
            summary: String(d.summary || ""),
            weightKg: Number(d.weightKg || 4.25),
            status: d.status === "completed" ? "completed" : "upcoming",
            reminderEnabled: Boolean(d.reminderEnabled),
          };
        });
        setAppointments(nextAppts);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, apptsPath);
      }
    );

    return () => {
      unsubHousehold();
      unsubMeals();
      unsubAppts();
    };
  }, [authReady, uid, cloudHouseholdId]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Connexion Google interrompue.";
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const addMeal = useCallback(
    async (mealInput: Omit<MealEntry, "id" | "authorId">) => {
      const mealId = sanitizeId(`meal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const cleanMeal: MealEntry = {
        id: mealId,
        authorId: uid || "local",
        caregiverName: mealInput.caregiverName.trim().slice(0, 40) || activeCaregiver,
        mealType: mealInput.mealType,
        title: mealInput.title.trim().slice(0, 100) || "Repas",
        grams: Math.min(500, Math.max(1, Math.round(mealInput.grams))),
        appetite: mealInput.appetite,
        note: mealInput.note.trim().slice(0, 300),
        fedAtIso: mealInput.fedAtIso.slice(0, 40),
      };

      if (uid && cloudHouseholdId) {
        const path = `households/${cloudHouseholdId}/meals`;
        try {
          await setDoc(doc(db, "households", cloudHouseholdId, "meals", mealId), {
            authorId: uid,
            caregiverName: cleanMeal.caregiverName,
            mealType: cleanMeal.mealType,
            title: cleanMeal.title,
            grams: cleanMeal.grams,
            appetite: cleanMeal.appetite,
            note: cleanMeal.note,
            fedAtIso: cleanMeal.fedAtIso,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        setMeals((prev) => [cleanMeal, ...prev]);
      }
    },
    [uid, cloudHouseholdId, activeCaregiver]
  );

  const quickFeed = useCallback(async () => {
    await addMeal({
      caregiverName: activeCaregiver,
      mealType: "croquettes",
      title: "Croquettes saumon",
      grams: 45,
      appetite: "super",
      note: "A tout dévoré avec appétit",
      fedAtIso: new Date().toISOString(),
    });
  }, [addMeal, activeCaregiver]);

  const deleteMeal = useCallback(
    async (mealId: string) => {
      if (uid && cloudHouseholdId) {
        const path = `households/${cloudHouseholdId}/meals/${mealId}`;
        try {
          await deleteDoc(doc(db, "households", cloudHouseholdId, "meals", mealId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setMeals((prev) => prev.filter((m) => m.id !== mealId));
      }
    },
    [uid, cloudHouseholdId]
  );

  const addAppointment = useCallback(
    async (apptInput: Omit<VetAppointment, "id" | "authorId">) => {
      const apptId = sanitizeId(`appt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const cleanAppt: VetAppointment = {
        id: apptId,
        authorId: uid || "local",
        category: apptInput.category.trim().slice(0, 60),
        title: apptInput.title.trim().slice(0, 120),
        clinicName: apptInput.clinicName.trim().slice(0, 100),
        doctorName: apptInput.doctorName.trim().slice(0, 80),
        address: apptInput.address.trim().slice(0, 160),
        dateIso: apptInput.dateIso.slice(0, 40),
        summary: apptInput.summary.trim().slice(0, 400),
        weightKg: Math.min(25, Math.max(0.5, Number(apptInput.weightKg) || 4.25)),
        status: apptInput.status,
        reminderEnabled: Boolean(apptInput.reminderEnabled),
      };

      if (uid && cloudHouseholdId) {
        const path = `households/${cloudHouseholdId}/appointments`;
        try {
          await setDoc(
            doc(db, "households", cloudHouseholdId, "appointments", apptId),
            {
              authorId: uid,
              category: cleanAppt.category,
              title: cleanAppt.title,
              clinicName: cleanAppt.clinicName,
              doctorName: cleanAppt.doctorName,
              address: cleanAppt.address,
              dateIso: cleanAppt.dateIso,
              summary: cleanAppt.summary,
              weightKg: cleanAppt.weightKg,
              status: cleanAppt.status,
              reminderEnabled: cleanAppt.reminderEnabled,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        setAppointments((prev) => [...prev, cleanAppt]);
      }
    },
    [uid, cloudHouseholdId]
  );

  const updateAppointment = useCallback(
    async (id: string, updates: Partial<VetAppointment>) => {
      if (uid && cloudHouseholdId) {
        const path = `households/${cloudHouseholdId}/appointments/${id}`;
        try {
          const payload: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (updates.category !== undefined)
            payload.category = updates.category.slice(0, 60);
          if (updates.title !== undefined)
            payload.title = updates.title.slice(0, 120);
          if (updates.clinicName !== undefined)
            payload.clinicName = updates.clinicName.slice(0, 100);
          if (updates.doctorName !== undefined)
            payload.doctorName = updates.doctorName.slice(0, 80);
          if (updates.address !== undefined)
            payload.address = updates.address.slice(0, 160);
          if (updates.dateIso !== undefined)
            payload.dateIso = updates.dateIso.slice(0, 40);
          if (updates.summary !== undefined)
            payload.summary = updates.summary.slice(0, 400);
          if (updates.weightKg !== undefined)
            payload.weightKg = Math.min(25, Math.max(0.5, Number(updates.weightKg)));
          if (updates.reminderEnabled !== undefined)
            payload.reminderEnabled = Boolean(updates.reminderEnabled);

          await updateDoc(
            doc(db, "households", cloudHouseholdId, "appointments", id),
            payload
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setAppointments((prev) =>
          prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
        );
      }
    },
    [uid, cloudHouseholdId]
  );

  const updateHousehold = useCallback(
    async (updates: Partial<HouseholdProfile>) => {
      if (uid && cloudHouseholdId) {
        const path = `households/${cloudHouseholdId}`;
        try {
          const payload: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (updates.name !== undefined)
            payload.name = updates.name.slice(0, 80);
          if (updates.petWeightKg !== undefined)
            payload.petWeightKg = Math.min(
              25,
              Math.max(0.5, Number(updates.petWeightKg))
            );
          await updateDoc(doc(db, "households", cloudHouseholdId), payload);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setHousehold((prev) => ({ ...prev, ...updates }));
      }
    },
    [uid, cloudHouseholdId]
  );

  return {
    user,
    authError,
    isCloudSynced: Boolean(user && cloudHouseholdId),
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
  };
}
