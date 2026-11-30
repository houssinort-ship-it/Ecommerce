// Saisie de la clé API Gemini : elle est enregistrée dans le fichier .env
// (GEMINI_API_KEY) par la route POST /api/gemini-key du serveur de dev Vite.
import { useState } from "react";
import axios from "axios";

const ApiKeyGemini = () => {
  const [cle, setCle] = useState(import.meta.env.GEMINI_API_KEY || "");
  const [etat, setEtat] = useState(""); // message court sous le formulaire

  // Vite écrit la clé dans .env, puis recharge la page
  const enregistrer = (e) => {
    e.preventDefault();
    setEtat("Enregistrement...");
    axios
      .post("/api/gemini-key", { cle })
      .then(() => setEtat("Clé enregistrée, rechargement..."))
      .catch(() => setEtat("Échec : npm run dev est-il lancé ?"));
  };

  return (
    <form className="d-flex flex-column" onSubmit={enregistrer}>
      <div className="d-flex">
        <input
          type="password"
          className="form-control form-control-sm me-2"
          placeholder="Clé API Gemini"
          value={cle}
          onChange={(e) => setCle(e.target.value)}
          aria-label="Clé API Gemini"
        />
        <button className="btn btn-sm btn-outline-light text-nowrap">
          Enregistrer
        </button>
      </div>
      {etat && <small className="text-white-50 mt-1">{etat}</small>}
    </form>
  );
};

export default ApiKeyGemini;
