import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === "production";

interface MealPayload {
  caregiverName?: string;
  mealType?: string;
  title?: string;
  grams?: number;
  appetite?: string;
  note?: string;
  fedAtIso?: string;
}

interface AppointmentPayload {
  title?: string;
  clinicName?: string;
  doctorName?: string;
  dateIso?: string;
  status?: string;
  summary?: string;
  weightKg?: number;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/vet-summary", async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Clé API Gemini manquante. Veuillez vérifier ou ajouter GEMINI_API_KEY dans le panneau Settings > Secrets d'AI Studio.",
        });
        return;
      }

      const {
        petName = "Flynn",
        petAge = "3 ans",
        petWeightKg = 4.25,
        meals = [],
        appointments = [],
      } = (req.body || {}) as {
        petName?: string;
        petAge?: string;
        petWeightKg?: number;
        meals?: MealPayload[];
        appointments?: AppointmentPayload[];
      };

      const safeMeals = Array.isArray(meals) ? meals.slice(0, 40) : [];
      const safeAppointments = Array.isArray(appointments)
        ? appointments.slice(0, 15)
        : [];

      const prompt = `Tu es un assistant vétérinaire bienveillant et précis qui aide les propriétaires de chats à préparer leur consultation.
Analyse les données suivantes pour ${String(petName).slice(0, 40)} (${String(petAge).slice(0, 30)}, ${Number(petWeightKg) || 4.25} kg) et réponds strictement en français.

Historique récent des repas :
${JSON.stringify(safeMeals, null, 2)}

Rendez-vous et historique vétérinaire :
${JSON.stringify(safeAppointments, null, 2)}

Produis un bilan structuré pour préparer la visite chez le vétérinaire :
- Un score d'appétit et de régularité réaliste entre 0 et 100.
- Une synthèse concise (2 à 3 phrases) de l'appétit, de la digestion et des observations notables.
- Les pourcentages réalistes de répartition entre croquettes, pâtée et friandises (somme = 100).
- 3 questions pertinentes et précises à poser au vétérinaire lors du prochain rendez-vous.
- Une recommandation de ration journalière en grammes adaptée à son profil.`;

      const config = {
        systemInstruction:
          "Tu es un assistant vétérinaire expert en nutrition féline. Réponds uniquement avec un JSON valide respectant le schéma fourni, en français naturel et rassurant.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: {
              type: Type.INTEGER,
              description: "Score d'appétit et de régularité de 0 à 100.",
            },
            summary: {
              type: Type.STRING,
              description:
                "Synthèse claire et concise de 2 à 3 phrases sur l'alimentation et le comportement.",
            },
            digestiveStatus: {
              type: Type.STRING,
              description: "Court qualificatif d'état (ex: Très bon appétit).",
            },
            croquettesPct: {
              type: Type.INTEGER,
              description: "Pourcentage de croquettes (0-100).",
            },
            pateePct: {
              type: Type.INTEGER,
              description: "Pourcentage de pâtée humide (0-100).",
            },
            friandisesPct: {
              type: Type.INTEGER,
              description: "Pourcentage de friandises (0-100).",
            },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Liste de 3 questions ciblées pour le vétérinaire.",
            },
            recommendedDailyGrams: {
              type: Type.INTEGER,
              description: "Ration journalière indicative en grammes.",
            },
          },
          required: [
            "score",
            "summary",
            "digestiveStatus",
            "croquettesPct",
            "pateePct",
            "friandisesPct",
            "suggestedQuestions",
            "recommendedDailyGrams",
          ],
        },
      };

      const modelsToTry = [
        { model: "gemini-4-hydrogen", delayMs: 0 },
        { model: "gemini-4-hydrogen", delayMs: 900 },
        { model: "gemini-3.1-flash-lite", delayMs: 1200 },
      ];

      let responseText: string | undefined;
      let lastError: unknown;

      for (const attempt of modelsToTry) {
        if (attempt.delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
        }
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: prompt,
            config,
          });
          responseText = (response.text ?? "").trim();
          if (responseText) break;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes("503") ||
            msg.includes("UNAVAILABLE") ||
            msg.includes("high demand") ||
            msg.includes("overloaded");
          if (!isTransient) {
            throw err;
          }
        }
      }

      if (!responseText) {
        if (lastError) throw lastError;
        res.status(502).json({
          error: "Réponse vide reçue du service Gemini.",
        });
        return;
      }

      const parsed = JSON.parse(responseText);
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erreur inconnue du service IA.";
      console.error("Error in /api/vet-summary:", message);
      if (message.includes("503") || message.includes("UNAVAILABLE")) {
        res.status(503).json({
          error:
            "Le service Gemini est momentanément très sollicité. Réessayez dans quelques secondes.",
        });
        return;
      }
      const status =
        message.includes("403") || message.includes("PERMISSION_DENIED")
          ? 403
          : message.includes("429") || message.includes("RESOURCE_EXHAUSTED")
            ? 429
            : 500;
      res.status(status).json({
        error: `Impossible de générer le bilan IA : ${message}`,
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Chat'Pitre server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
