import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api, { apiError } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { LIVRAISON } from '../lib/format';

const CartContext = createContext(null);
const PANIER_VIDE = { items: [], sousTotal: 0, totalArticles: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState(PANIER_VIDE);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(null); // id d'article en cours de mise à jour
  const [pret, setPret] = useState(false); // premier chargement terminé

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(PANIER_VIDE);
      setPret(true);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/cart');
      setCart(res.data);
    } catch {
      // Panier indisponible : on garde un panier vide plutôt que de bloquer la page
      setCart(PANIER_VIDE);
    } finally {
      setLoading(false);
      setPret(true);
    }
  }, [user]);

  // Le panier est restauré à la connexion et vidé à la déconnexion
  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (articleId, quantite = 1, designation = '') => {
      if (!user) return { needsAuth: true };
      setPending(articleId);
      try {
        const res = await api.post('/cart/items', { articleId, quantite });
        setCart(res.data);
        if (res.data.message) toast.toast(res.data.message);
        else
          toast.success(
            designation
              ? `« ${designation} » ajouté au panier`
              : 'Article ajouté au panier'
          );
        return { ok: true };
      } catch (error) {
        toast.error(apiError(error, "Impossible d'ajouter l'article au panier"));
        return { error: true };
      } finally {
        setPending(null);
      }
    },
    [user, toast]
  );

  const updateQty = useCallback(
    async (articleId, quantite) => {
      setPending(articleId);
      try {
        const res = await api.patch(`/cart/items/${articleId}`, { quantite });
        setCart(res.data);
      } catch (error) {
        toast.error(apiError(error, 'Impossible de mettre à jour le panier'));
      } finally {
        setPending(null);
      }
    },
    [toast]
  );

  const removeItem = useCallback(
    async (articleId, designation = '') => {
      setPending(articleId);
      try {
        const res = await api.delete(`/cart/items/${articleId}`);
        setCart(res.data);
        toast.toast(
          designation ? `« ${designation} » retiré du panier` : 'Article retiré du panier'
        );
      } catch (error) {
        toast.error(apiError(error, "Impossible de retirer l'article"));
      } finally {
        setPending(null);
      }
    },
    [toast]
  );

  const clearCart = useCallback(async () => {
    try {
      const res = await api.delete('/cart');
      setCart(res.data);
      toast.toast('Panier vidé');
    } catch (error) {
      toast.error(apiError(error, 'Impossible de vider le panier'));
    }
  }, [toast]);

  // Livraison calculée côté serveur à la commande : on l'affiche ici pour que
  // le client voie le même montant avant de valider.
  const livraison =
    cart.items.length === 0 || cart.sousTotal >= LIVRAISON.seuilGratuit
      ? 0
      : LIVRAISON.frais;
  const total = Math.round((cart.sousTotal + livraison) * 100) / 100;

  const value = useMemo(
    () => ({
      cart,
      loading,
      pret,
      pending,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      refresh,
      livraison,
      total,
    }),
    [cart, loading, pret, pending, addItem, updateQty, removeItem, clearCart, refresh, livraison, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  return useContext(CartContext);
}
