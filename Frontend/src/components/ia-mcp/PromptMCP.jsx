// ============================================================
// Composant commun des pages IA-MCP
// props.tools     : noms des tools MCP données à l'agent
// props.colonnes  : colonnes du tableau [[champ, titre], ...]
// ============================================================

import { useEffect, useState } from "react";
import { listerTools } from "../../services/mcpClient";
import { executerAgent } from "../../services/agentIA";
import ApiKeyGemini from "../ApiKeyGemini";
import "./agent.css";

const valeur = (objet, champ) =>
  champ.split(".").reduce((o, cle) => o?.[cle], objet);

const PLACEHOLDER =
  "Ex. : Quelles sont les sous-catégories de la catégorie Informatique ?";

const PromptMCP = ({ titre, tools, colonnes }) => {
  const [toolsMCP, setToolsMCP] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [echanges, setEchanges] = useState([]);
  const [historique, setHistorique] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState("");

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

  const effacer = () => {
    setEchanges([]);
    setHistorique([]);
    setErreur("");
  };

  const data = echanges.at(-1)?.etapes.at(-1)?.data;
  const liste = Array.isArray(data) ? data : data?._id ? [data] : [];

  return (
    <div className="lab">
      <header className="lab-head">
        <div>
          <h1>{titre}</h1>
          <p>{toolsMCP.length} tools MCP chargées depuis le serveur MCP.</p>
        </div>
        <ApiKeyGemini />
      </header>

      <form onSubmit={envoyer} className="lab-form">
        <div className="field">
          <label htmlFor="prompt-agent">Question posée à l&apos;agent</label>
          <textarea
            id="prompt-agent"
            rows={3}
            placeholder={
              echanges.length ? "Posez une question de suivi…" : PLACEHOLDER
            }
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </div>
        <div className="lab-form-actions">
          <button
            type="submit"
            className="btn-solid btn-press"
            disabled={loading || !prompt.trim()}
          >
            {loading ? "L'agent travaille…" : "Envoyer"}
          </button>
          <span className="account-hint">
            {echanges.length > 0
              ? `${echanges.length} échange${echanges.length > 1 ? "s" : ""} en mémoire : l'agent garde le contexte.`
              : "Chaque question est indépendante tant que vous n'avez rien envoyé."}
          </span>
        </div>
      </form>

      {erreur && (
        <div className="notice" role="alert">
          {erreur}
        </div>
      )}

      {echanges.map((echange, index) => (
        <div className="echange lab-exchange" key={index}>
          <div className="lab-question">
            <p>{echange.prompt}</p>
          </div>

          <p className="lab-tools">
            <span className="account-hint">Tools utilisées :</span>{" "}
            {echange.etapes.length === 0 && (
              <span className="account-hint">aucune</span>
            )}
            {echange.etapes.map((etape, i) => (
              <span className="pill" key={i}>
                {etape.tool}
              </span>
            ))}
          </p>

          <div className="lab-answer">{echange.reponse}</div>
        </div>
      ))}

      {echanges.length > 0 && (
        <button
          type="button"
          className="btn-line btn-sm btn-press"
          onClick={effacer}
        >
          Effacer la conversation
        </button>
      )}

      {liste.length > 0 && (
        <div className="admin-table-wrap" style={{ marginTop: 24 }}>
          <table className="table">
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
                          width={54}
                          height={54}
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
