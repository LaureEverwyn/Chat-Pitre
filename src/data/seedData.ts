import {
  AiVetSummary,
  HouseholdProfile,
  MealEntry,
  VetAppointment,
} from "../types";

export const DEFAULT_HOUSEHOLD: HouseholdProfile = {
  id: "local-foyer-flynn",
  ownerId: "local",
  name: "Foyer : Laure & Lucas",
  petName: "Flynn",
  petAge: "3 ans",
  petWeightKg: 4.25,
  caregivers: ["Laure", "Lucas"],
};

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysFromNowIso(days: number, hour = 14, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSeedMeals(): MealEntry[] {
  return [
    {
      id: "meal-seed-1",
      authorId: "local",
      caregiverName: "Laure",
      mealType: "croquettes",
      title: "Croquettes saumon",
      grams: 45,
      appetite: "super",
      note: "A tout dévoré avec appétit",
      fedAtIso: hoursAgoIso(2),
    },
    {
      id: "meal-seed-2",
      authorId: "local",
      caregiverName: "Lucas",
      mealType: "patee",
      title: "Pâtée thon & légumes",
      grams: 85,
      appetite: "lent",
      note: "A laissé un peu de jus dans l'assiette",
      fedAtIso: hoursAgoIso(15),
    },
    {
      id: "meal-seed-3",
      authorId: "local",
      caregiverName: "Laure",
      mealType: "friandise",
      title: "Friandise au canard (×2)",
      grams: 10,
      appetite: "super",
      note: "",
      fedAtIso: hoursAgoIso(22),
    },
    {
      id: "meal-seed-4",
      authorId: "local",
      caregiverName: "Lucas",
      mealType: "croquettes",
      title: "Croquettes saumon",
      grams: 45,
      appetite: "super",
      note: "A bien bu son eau fraîche ensuite",
      fedAtIso: hoursAgoIso(39),
    },
    {
      id: "meal-seed-5",
      authorId: "local",
      caregiverName: "Laure",
      mealType: "patee",
      title: "Pâtée volaille douce",
      grams: 85,
      appetite: "reste",
      note: "Un peu moins d'appétit le soir du vermifuge",
      fedAtIso: hoursAgoIso(62),
    },
    {
      id: "meal-seed-6",
      authorId: "local",
      caregiverName: "Laure",
      mealType: "croquettes",
      title: "Croquettes saumon",
      grams: 45,
      appetite: "super",
      note: "Gamelle vide en 5 minutes",
      fedAtIso: hoursAgoIso(74),
    },
  ];
}

export function createSeedAppointments(): VetAppointment[] {
  return [
    {
      id: "appt-seed-upcoming",
      authorId: "local",
      category: "Vaccination & Prévention",
      title: "Vaccin annuel & Bilan de santé",
      clinicName: "Clinique Vétérinaire des Lilas",
      doctorName: "Dr. Martin",
      address: "12 rue des Fleurs, 75020 Paris",
      dateIso: daysFromNowIso(2, 14, 30),
      summary: "Vaccin annuel & contrôle antiparasitaire",
      weightKg: 4.25,
      status: "upcoming",
      reminderEnabled: true,
    },
    {
      id: "appt-seed-past-1",
      authorId: "local",
      category: "Suivi Post-opératoire",
      title: "Contrôle post-opératoire et pesée",
      clinicName: "Clinique Vétérinaire des Lilas",
      doctorName: "Dr. Martin",
      address: "12 rue des Fleurs, 75020 Paris",
      dateIso: "2024-02-12T10:30:00.000Z",
      summary:
        "Cicatrisation impeccable suite au détartrage. Dr. Martin recommande de poursuivre l'alternance d'hydratation (pâtée humide le matin).",
      weightKg: 4.2,
      status: "completed",
      reminderEnabled: false,
    },
    {
      id: "appt-seed-past-2",
      authorId: "local",
      category: "Prévention",
      title: "Rappel coryza & vermifuge automne",
      clinicName: "Clinique Vétérinaire des Lilas",
      doctorName: "Dr. Martin",
      address: "12 rue des Fleurs, 75020 Paris",
      dateIso: "2023-11-14T15:00:00.000Z",
      summary:
        "Poids stable à 4,15 kg, pelage brillant et auscultation cardiaque normale.",
      weightKg: 4.15,
      status: "completed",
      reminderEnabled: false,
    },
    {
      id: "appt-seed-past-3",
      authorId: "local",
      category: "Soins dentaires",
      title: "Bilan bucco-dentaire annuel",
      clinicName: "Clinique Vétérinaire des Lilas",
      doctorName: "Dr. Martin",
      address: "12 rue des Fleurs, 75020 Paris",
      dateIso: "2023-08-22T09:45:00.000Z",
      summary:
        "Léger tartre constaté sur les molaires supérieures, détartrage préventif conseillé à l'hiver.",
      weightKg: 4.1,
      status: "completed",
      reminderEnabled: false,
    },
  ];
}

export const INITIAL_AI_PREVIEW: AiVetSummary = {
  score: 94,
  summary:
    "Sur les 7 derniers jours, Flynn a consommé 2 repas réguliers par jour avec une excellente hydratation mixte (croquettes saumon et pâtée). Une légère baisse d'appétit ponctuelle a été notée après son vermifuge, rapidement résorbée.",
  digestiveStatus: "Synthèse d'appétit & digestion",
  croquettesPct: 55,
  pateePct: 38,
  friandisesPct: 7,
  suggestedQuestions: [
    "Est-ce optimal d'alterner croquettes saumon et pâtée chaque jour pour son hydratation ?",
    "Quelle dose journalière recommandée pour son poids actuel (4,25 kg) ?",
    "Faut-il renouveler le vermifuge ou le traitement antiparasitaire ce mois-ci ?",
  ],
  recommendedDailyGrams: 130,
  generatedAtIso: new Date().toISOString(),
};
