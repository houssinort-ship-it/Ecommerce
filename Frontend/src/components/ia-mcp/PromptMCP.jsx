// ============================================================
// Composant commun des pages IA-MCP
// props.tools     : noms des tools MCP données à l'agent
// props.colonnes  : colonnes du tableau [[champ, titre], ...]
//
// La conversation est gardée en mémoire : l'agent reçoit l'historique
// des échanges du composant, donc une question de suivi (« et les
// sous-catégories de celle-ci ? ») reste compréhensible.
// ============================================================

import { useEffect, useState } from "react";
import { listerTools } from "../../services/mcpClient";
import { executerAgent } from "../../services/agentIA";
import "./agent.css";

// Valeur d'un champ, ex : "scategorieID.nomscategorie"
const valeur = (objet, champ) =>
  champ.split(".").reduce((o, cle) => o?.[cle], objet);

const PLACEHOLDER =
  "Ex. : Quelles sont les sous-catégories de la catégorie Informatique ?";

const PromptMCP = ({ titre, tools, colonnes }) => {
  const [toolsMCP, setToolsMCP] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [echanges, setEchanges] = useState([]); // [{ prompt, reponse, etapes }]
  const [historique, setHistorique] = useState([]); // contents Gemini
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState("");

  // Au chargement : on garde les tools MCP de ce composant
  useEffect(() => {
    let annule = false;
    listerTools()
      .then((liste) => {
        if (!annule) setToolsMCP(liste.filter((t) => tools.includes(t.name)));
      })
      .catch((error) => {
        if (!annule) setErreur(`Serveur MCP injoignable : ${error.message}`);
      });
    return () => {
      annule = true;
    };
  }, [tools]);

  const envoyer = async (e) => {
    e.preventDefault();
    const question = prompt.trim();
    if (!question) return;

    setLoading(true);
    setErreur("");
    try {
      const resultat = await executerAgent(question, toolsMCP, historique);
      setHistorique(resultat.historique);
      setEchanges((precedents) => [...precedents, { prompt: question, ...resultat }]);
      setPrompt("");
    } catch (error) {
      setErreur(error.message);
    }
    setLoading(false);
  };

  // Effacer : on oublie la conversation ET l'historique envoyé au modèle
  const effacer = () => {
    setEchanges([]);
    setHistorique([]);
    setErreur("");
  };

  // Données de la dernière tool du dernier échange : liste ou objet seul
  const data = echanges.at(-1)?.etapes.at(-1)?.data;
  const liste = Array.isArray(data) ? data : data?._id ? [data] : [];

  return (
    <div className="container my-4">
      <h1 className="h3">{titre}</h1>
      <p className="text-muted small">
        {toolsMCP.length} tools MCP chargées depuis le serveur MCP.
      </p>

      <form onSubmit={envoyer} className="mb-3">
        <textarea
          className="form-control mb-2"
          rows={3}
          placeholder={echanges.length ? "Posez une question de suivi..." : PLACEHOLDER}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          aria-label="Question posée à l'agent"
        />
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="submit"
            className="btn btn-primary btn-press"
            disabled={loading || !prompt.trim()}
          >
            {loading ? "L'agent travaille..." : "Envoyer"}
          </button>
          <span className="text-muted small">
            {echanges.length > 0
              ? `${echanges.length} échange${echanges.length > 1 ? "s" : ""} en mémoire : l'agent garde le contexte.`
              : "Chaque question est indépendante tant que vous n'avez rien envoyé."}
          </span>
        </div>
      </form>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      {echanges.map((echange, index) => (
        <div className="echange mb-3" key={index}>
          <div className="d-flex justify-content-end mb-2">
            <div
              className="bg-body-secondary border rounded-3 px-3 py-2 small"
              style={{ maxWidth: "80%", whiteSpace: "pre-wrap" }}
            >
              {echange.prompt}
            </div>
          </div>

          <p className="small mb-1">
            <span className="text-muted">Tools utilisées :</span>{" "}
            {echange.etapes.length === 0 && (
              <span className="text-muted">aucune</span>
            )}
            {echange.etapes.map((etape, i) => (
              <span key={i} className="badge bg-info text-dark me-1">
                {etape.tool}
              </span>
            ))}
          </p>

          <div
            className="alert alert-secondary mb-2"
            style={{ whiteSpace: "pre-wrap" }}
          >
            {echange.reponse}
          </div>
        </div>
      ))}

      {echanges.length > 0 && (
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary btn-press"
          onClick={effacer}
        >
          Effacer
        </button>
      )}

      {liste.length > 0 && (
        <div className="table-responsive mt-3">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                {colonnes.map(([champ, nom]) => (
                  <th key={champ}>{nom}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((ligne, i) => (
                <tr key={ligne._id ?? i}>
                  {colonnes.map(([champ]) => (
                    <td key={champ}>
                      {champ.startsWith("image") ? (
                        <img
                          src={valeur(ligne, champ)}
                          alt=""
                          width={60}
                          height={60}
                          style={{ objectFit: "contain" }}
                        />
                      ) : (
                        valeur(ligne, champ)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PromptMCP;
