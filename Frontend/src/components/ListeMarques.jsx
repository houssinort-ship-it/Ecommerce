import { useEffect, useState } from "react";
import { callTool } from "../services/mcpService";

// Liste des marques, récupérée via le serveur MCP (tool "list_marques")
function ListeMarques() {
  const [marques, setMarques] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    callTool("list_marques")
      .then((data) => setMarques(Array.isArray(data) ? data : []))
      .catch((err) => setErreur(err.message || "Impossible de charger les marques"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="lab">
        <div className="skeleton" style={{ height: 240, borderRadius: 14 }} />
      </div>
    );
  }

  return (
    <div className="lab">
      <header className="lab-head">
        <h1>Les marques</h1>
        <p>Liste des marques du catalogue, lue via le serveur MCP.</p>
      </header>

      {erreur ? (
        <div className="notice" role="alert">
          {erreur}
        </div>
      ) : marques.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">—</span>
          <h2>Aucune marque enregistrée.</h2>
          <p>Les marques apparaîtront ici dès qu&apos;un article sera rattaché.</p>
        </div>
      ) : (
        <div className="brand-wall">
          {marques.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}
    </div>
  );
}

export default ListeMarques;
