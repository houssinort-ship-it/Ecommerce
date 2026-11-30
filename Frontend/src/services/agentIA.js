// ============================================================
// Agent IA : le modèle Gemini choisit les tools MCP, l'agent les exécute
// et renvoie les résultats au modèle, jusqu'à sa réponse finale.
// ============================================================

import { GoogleGenAI } from "@google/genai";
import { executerTool } from "./mcpClient.js";

const INSTRUCTIONS =
  "Tu es l'agent IA d'une boutique e-commerce (prix en TND). " +
  "Utilise les tools pour répondre en français, en quelques phrases. " +
  "Ne demande jamais un id : retrouve-le avec une tool de liste. " +
  "Ne recopie pas les données, elles sont affichées dans un tableau. " +
  "Les échanges précédents sont fournis : appuie-toi dessus pour les " +
  "questions de suivi (« celle-ci », « le deuxième », « et pour … ? »).";

// Modèles essayés dans l'ordre. Le premier qui répond est gardé pour les tours
// suivants. GEMINI_MODEL (fichier .env) force un modèle précis ;
// gemini-2.5-flash n'est plus disponible pour les nouveaux comptes.
const MODELES = [
  import.meta.env.GEMINI_MODEL,
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
]
  .filter(Boolean)
  .map((m) => m.trim())
  .filter((m, i, liste) => liste.indexOf(m) === i);

// Le modèle est surchargé, retiré, inconnu ou saturé : on peut tenter le suivant
const modeleIndisponible = (error) => {
  const message = String(error?.message || "");
  return (
    /"code":(404|429|503)/.test(message) ||
    /UNAVAILABLE|NOT_FOUND|RESOURCE_EXHAUSTED|high demand|no longer available|is not found/i.test(
      message
    )
  );
};

// Message lisible pour l'utilisateur (les erreurs de l'API sont illisibles)
const messageClair = (error) => {
  const message = String(error?.message || "");
  if (/"code":429|RESOURCE_EXHAUSTED/.test(message)) {
    return new Error(
      "Quota Gemini atteint (5 requêtes/minute en offre gratuite). Patientez une minute puis réessayez."
    );
  }
  if (/API_KEY_INVALID|API key not valid|"code":403/.test(message)) {
    return new Error(
      "Clé API Gemini invalide : saisissez une clé valide dans le menu puis cliquez sur Enregistrer."
    );
  }
  if (/"code":404|no longer available/.test(message)) {
    return new Error(
      "Aucun modèle Gemini disponible. Définissez GEMINI_MODEL dans frontend/.env (ex. GEMINI_MODEL=gemini-3.5-flash)."
    );
  }
  return error;
};

// Copie d'un JSON Schema sans la clé "$schema" (refusée par Gemini)
const sansSchema = (schema) => {
  if (Array.isArray(schema)) return schema.map(sansSchema);
  if (!schema || typeof schema !== "object") return schema;

  const copie = {};
  for (const [cle, valeur] of Object.entries(schema)) {
    if (cle === "$schema") continue;
    copie[cle] = sansSchema(valeur);
  }
  return copie;
};

// L'historique envoyé au modèle reste court : les 6 derniers échanges.
const HISTORIQUE_MAX = 12; // 1 échange = 2 à 4 messages (prompt, tools, réponse)

// Garde la fin de l'historique en commençant par un message utilisateur
const tronquer = (contents) => {
  if (contents.length <= HISTORIQUE_MAX) return contents;
  const coupe = contents.slice(contents.length - HISTORIQUE_MAX);
  while (coupe.length && !coupe[0].parts?.some((part) => part.text)) {
    coupe.shift();
  }
  return coupe;
};

export const executerAgent = async (prompt, tools, historique = []) => {
  // Clé lue dans le fichier .env (GEMINI_API_KEY) à chaque appel
  const cle = import.meta.env.GEMINI_API_KEY;
  if (!cle) {
    throw new Error(
      "Clé API Gemini manquante : saisissez-la dans le menu puis cliquez sur Enregistrer."
    );
  }

  const ai = new GoogleGenAI({
    apiKey: cle,
    httpOptions: { apiVersion: "v1beta" },
  });

  const config = {
    systemInstruction: INSTRUCTIONS,
    // chaque tool MCP devient une "functionDeclaration" Gemini
    tools: [
      {
        functionDeclarations: tools.map((t) => ({
          name: t.name,
          description: t.description,
          // Gemini n'accepte pas la clé "$schema" du JSON Schema de zod
          parametersJsonSchema: sansSchema(t.inputSchema),
        })),
      },
    ],
  };

  // historique = échanges précédents du même composant (fournis par l'appelant)
  const contents = [...historique, { role: "user", parts: [{ text: prompt }] }];
  const etapes = []; // tools exécutées : { tool, arguments, data }
  let indexModele = 0; // modèle qui a répondu (réutilisé aux tours suivants)

  // Appelle le modèle en passant au suivant s'il est indisponible
  const appelerModele = async () => {
    let derniereErreur;
    for (let i = indexModele; i < MODELES.length; i++) {
      try {
        const reponse = await ai.models.generateContent({
          model: MODELES[i],
          contents,
          config,
        });
        indexModele = i;
        return reponse;
      } catch (error) {
        derniereErreur = error;
        if (i === MODELES.length - 1 || !modeleIndisponible(error)) break;
        console.warn(
          `Modèle ${MODELES[i]} indisponible, essai avec ${MODELES[i + 1]}`
        );
      }
    }
    throw messageClair(derniereErreur);
  };

  for (let tour = 0; tour < 5; tour++) {
    const response = await appelerModele();

    // Pas de tool demandée : c'est la réponse finale
    if (!response.functionCalls?.length) {
      return {
        reponse: response.text,
        etapes,
        historique: tronquer(contents),
      };
    }

    // Sinon : on exécute les tools demandées et on renvoie les résultats au modèle
    contents.push(response.candidates[0].content);

    const resultats = [];
    for (const { id, name, args } of response.functionCalls) {
      let data;
      try {
        data = await executerTool(name, args);
      } catch (error) {
        data = { erreur: error.message };
      }
      etapes.push({ tool: name, arguments: args, data });
      resultats.push({
        functionResponse: { id, name, response: { result: data } },
      });
    }
    contents.push({ role: "user", parts: resultats });
  }

  return {
    reponse: "Nombre maximum d'étapes atteint.",
    etapes,
    historique: tronquer(contents),
  };
};
