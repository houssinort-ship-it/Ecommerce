// Saisie de la clé API Gemini : elle est enregistrée dans le fichier .env
// (GEMINI_API_KEY) par la route POST /api/gemini-key du serveur de dev Vite.
import { useState } from "react";
import axios from "axios";

const ApiKeyGemini = () => {
  const [cle, setCle] = useState(import.meta.env.GEMINI_API_KEY || "");
  const [etat, setEtat] = useState("");

  const enregistrer = (e) => {
    e.preventDefault();
    setEtat("Enregistrement…");
    axios
      .post("/api/gemini-key", { cle })
      .then(() => setEtat("Clé enregistrée, rechargement…"))
      .catch(() => setEtat("Échec : npm run dev est-il lancé ?"));
  };

  return (
    <form className="api-key" onSubmit={enregistrer}>
      <div className="field">
        <label htmlFor="gemini-key">Clé API Gemini</label>
        <div className="api-key-row">
          <input
            id="gemini-key"
            type="password"
            placeholder="Collez la clé du laboratoire"
            value={cle}
            onChange={(e) => setCle(e.target.value)}
          />
          <button type="submit" className="btn-line btn-sm">
            Enregistrer
          </button>
        </div>
      </div>
      {etat && <p className="account-hint">{etat}</p>}
    </form>
  );
};

export default ApiKeyGemini;
