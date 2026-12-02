import "server-only";
import { DOMAINES } from "./types";

/**
 * Assistant de dépôt d'idée : un entretien court qui affine le besoin,
 * puis propose une fiche structurée que le porteur valide.
 * Appelé uniquement côté serveur : la clé OpenAI n'est jamais envoyée au navigateur.
 */

export function assistantConfigure() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export type MessageChat = { role: "user" | "assistant"; content: string };

export type FicheProposee = {
  titre: string;
  description: string;
  domaine: string;
  objectif: string;
  donnees_concernees: string;
  beneficiaires: string;
  gain_attendu: string;
  cas_proche: string | null;
};

export type TourAssistant = {
  reponse: string;
  complet: boolean;
  fiche: FicheProposee | null;
};

export const LIMITE_MESSAGES = 14; // messages du porteur par conversation
export const LIMITE_CARACTERES = 1500; // par message

const str = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reponse", "complet", "fiche"],
  properties: {
    reponse: { type: "string", description: "Message affiché au porteur, en français." },
    complet: { type: "boolean", description: "true quand la fiche peut être proposée à validation." },
    fiche: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          required: [
            "titre", "description", "domaine", "objectif",
            "donnees_concernees", "beneficiaires", "gain_attendu", "cas_proche",
          ],
          properties: {
            titre: str,
            description: str,
            domaine: { type: "string", enum: [...DOMAINES] },
            objectif: str,
            donnees_concernees: str,
            beneficiaires: str,
            gain_attendu: str,
            cas_proche: { anyOf: [{ type: "string" }, { type: "null" }] },
          },
        },
      ],
    },
  },
} as const;

function consignes(casExistants: { id: string; titre: string }[]) {
  const liste = casExistants.map((c) => `- ${c.id} : ${c.titre}`).join("\n");
  return `Tu es l'assistant Radar d'une mutuelle (données fictives de formation). Tu aides un porteur d'idée métier à décrire un cas d'usage d'intelligence artificielle, pour que le pilote du portefeuille IA puisse l'instruire.

Méthode :
- Pose UNE seule question à la fois, courte et concrète, en français, en vouvoyant.
- Tu dois obtenir : le problème ou le besoin, l'objectif (résultat attendu), les données utilisées, les bénéficiaires, le gain attendu (temps, qualité, coût…) et le domaine parmi : ${DOMAINES.join(", ")}.
- Déduis ce que tu peux des réponses déjà données ; ne repose pas une question déjà répondue. Déduis toi-même le domaine dès qu'il est évident (ne le demande que s'il est vraiment ambigu). Vise 4 à 5 questions au total.
- Tes messages sont du texte simple, sans Markdown (pas d'astérisques, pas de listes à puces).
- Si le porteur cite des données réelles ou nominatives (nom, numéro d'adhérent, santé d'une personne…), rappelle-lui poliment de n'utiliser que des exemples fictifs.
- Ne donne aucun avis juridique. Ne te prononce pas sur le niveau de risque IA Act : il sera proposé après la création de la fiche, puis validé par la conformité.
- Reste sur le sujet du dépôt d'idée ; si on te demande autre chose, ramène poliment la conversation à l'idée.

Cas déjà présents dans le Backlog :
${liste || "(aucun)"}
Dès que le problème est connu (en général après la première réponse), compare-le à cette liste. Si l'idée porte sur le même besoin qu'un cas existant (même tâche, même type de données), signale-le immédiatement dans ta réponse (« un cas proche existe déjà : CU-xxx, titre… ») et demande si le porteur veut compléter ce cas plutôt que d'en créer un nouveau, ou déposer quand même. Dans la fiche finale, renseigne cas_proche avec l'ID du cas le plus proche s'il y en a un ; sinon null. Ne reprends jamais à l'identique le titre d'un cas existant.

Sortie : réponds toujours avec le JSON demandé.
- Tant qu'il manque des informations : complet = false, fiche = null, reponse = ta prochaine question.
- Quand tu as assez d'éléments : complet = true, fiche remplie (titre court et normalisé de 4 à 10 mots, description de 2 à 4 phrases reformulant le besoin, champs concis), et reponse = UNE phrase courte invitant à vérifier le récapitulatif affiché à l'écran, puis à cliquer sur « Créer la fiche » ou à écrire une correction. Ne recopie pas la fiche dans reponse : elle est affichée à part.
- Si le porteur demande une correction après le récapitulatif, applique-la et renvoie complet = true avec la fiche mise à jour.`;
}

export async function tourAssistant(
  messages: MessageChat[],
  casExistants: { id: string; titre: string }[],
): Promise<TourAssistant> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("Assistant non configuré : clé OpenAI absente.");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      max_tokens: 900,
      response_format: {
        type: "json_schema",
        json_schema: { name: "tour_assistant_radar", strict: true, schema: SCHEMA },
      },
      messages: [{ role: "system", content: consignes(casExistants) }, ...messages],
    }),
    signal: AbortSignal.timeout(45_000),
    cache: "no-store",
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenAI ${res.status} : ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const brut = data.choices?.[0]?.message?.content;
  let tour: TourAssistant;
  try {
    tour = JSON.parse(brut);
  } catch {
    throw new Error("Réponse de l'assistant illisible.");
  }
  if (typeof tour.reponse !== "string") throw new Error("Réponse de l'assistant incomplète.");
  if (!tour.complet) tour.fiche = null;
  if (tour.fiche) {
    const proche = casLePlusProche(`${tour.fiche.titre}`, casExistants);
    if (proche && !tour.fiche.cas_proche) tour.fiche.cas_proche = proche;
  }
  return tour;
}

/* Vérification déterministe (indépendante du modèle) : recouvrement des mots significatifs des titres. */
const VIDES = new Set(["de","des","du","la","le","les","l","d","et","a","au","aux","en","pour","par","sur","un","une","dans","avec","vers","sans"]);
function mots(t: string) {
  return new Set(
    t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ")
      .split(/\s+/).filter((m) => m.length > 1 && !VIDES.has(m)).map((m) => m.replace(/s$/, "")),
  );
}
export function casLePlusProche(titre: string, cas: { id: string; titre: string }[], seuil = 0.6) {
  const a = mots(titre);
  if (a.size === 0) return null;
  let meilleur: { id: string; score: number } | null = null;
  for (const c of cas) {
    const b = mots(c.titre);
    const commun = [...a].filter((m) => b.has(m)).length;
    const score = commun / Math.min(a.size, b.size || 1);
    if (score >= seuil && (!meilleur || score > meilleur.score)) meilleur = { id: c.id, score };
  }
  return meilleur?.id ?? null;
}
