import { useEffect, useState } from 'react';
import api from '../api';

// Les facettes du catalogue changent rarement : on les garde en mémoire pour
// la session afin que l'en-tête et la page boutique ne les rechargent pas.
let cache = null;
let promesse = null;

export function useFacets() {
  const [data, setData] = useState(cache);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (cache) return;
    if (!promesse) {
      promesse = api
        .get('/articles/facets')
        .then((res) => {
          cache = res.data;
          return res.data;
        })
        .catch((err) => {
          promesse = null;
          throw err;
        });
    }
    let vivant = true;
    promesse
      .then((d) => vivant && setData(d))
      .catch(() => vivant && setError(true));
    return () => {
      vivant = false;
    };
  }, []);

  return { data, error };
}
