// Instance axios unique de l'application (src/api.js).
// Ce module existe pour respecter la structure `services/` : importez-le
// plutôt que de créer une seconde instance axios.
export { default, apiError } from '../api';
