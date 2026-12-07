import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import api, { apiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Icon } from '../components/ui/Icon';
import { formatDate } from '../lib/format';

const FILTRES = [
  ['tous', 'Tous'],
  ['admin', 'Administrateurs'],
  ['user', 'Membres'],
];

const LIMITE = 25;

export default function AdminUsers() {
  const { user } = useAuth();
  const toast = useToast();

  const [saisie, setSaisie] = useState('');
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('tous');
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, admins: 0, pages: 1 });
  const [chargement, setChargement] = useState(true);
  const [chargementPlus, setChargementPlus] = useState(false);
  const [erreur, setErreur] = useState('');
  const [action, setAction] = useState(null);

  // Recherche différée : on n'interroge l'API qu'après une courte pause.
  useEffect(() => {
    const t = setTimeout(() => setRecherche(saisie.trim()), 320);
    return () => clearTimeout(t);
  }, [saisie]);

  useEffect(() => {
    setPage(1);
  }, [recherche, filtre]);

  const charger = useCallback(async () => {
    if (page === 1) setChargement(true);
    else setChargementPlus(true);
    setErreur('');
    try {
      const res = await api.get('/admin/users', {
        params: {
          q: recherche || undefined,
          role: filtre === 'tous' ? undefined : filtre,
          page,
          limit: LIMITE,
        },
      });
      setMeta({ total: res.data.total, admins: res.data.admins, pages: res.data.pages });
      setUsers((liste) => {
        const base = page === 1 ? [] : liste;
        const vus = new Set(base.map((u) => u._id));
        return [...base, ...res.data.users.filter((u) => !vus.has(u._id))];
      });
    } catch (error) {
      setErreur(apiError(error, 'Impossible de charger les comptes'));
    } finally {
      setChargement(false);
      setChargementPlus(false);
    }
  }, [recherche, filtre, page]);

  useEffect(() => {
    charger();
  }, [charger]);

  const changerRole = async (compte) => {
    const nouveau = compte.role === 'admin' ? 'user' : 'admin';
    const question =
      nouveau === 'admin'
        ? `Donner le rôle administrateur à ${compte.nom} ? Il pourra modifier le catalogue et gérer les comptes.`
        : `Retirer le rôle administrateur à ${compte.nom} ?`;
    if (!window.confirm(question)) return;

    setAction(compte._id);
    try {
      const res = await api.patch(`/admin/users/${compte._id}/role`, { role: nouveau });
      setUsers((liste) =>
        liste.map((u) => (u._id === compte._id ? { ...u, role: res.data.role } : u))
      );
      setMeta((m) => ({
        ...m,
        admins: Math.max(0, m.admins + (nouveau === 'admin' ? 1 : -1)),
      }));
      toast.success(
        nouveau === 'admin'
          ? `${compte.nom} est désormais administrateur`
          : `${compte.nom} repasse au rôle membre`
      );
    } catch (error) {
      toast.error(apiError(error, 'Impossible de modifier ce rôle'));
    } finally {
      setAction(null);
    }
  };

  const comptes = useMemo(
    () => users.map((u) => ({ ...u, soi: String(u._id) === String(user?.id) })),
    [users, user]
  );

  return (
    <div className="shell">
      <div className="page-head">
        <div>
          <h1>Utilisateurs</h1>
          <p>
            {meta.total} compte{meta.total > 1 ? 's' : ''} · {meta.admins}{' '}
            administrateur{meta.admins > 1 ? 's' : ''}
          </p>
        </div>
        <Link to="/compte?onglet=admin" className="btn-line">
          <Icon name="arrow-left" size={16} /> Catalogue
        </Link>
      </div>

      <div className="admin-toolbar">
        <div className="field admin-search">
          <label htmlFor="recherche-compte" className="visually-hidden">
            Rechercher un compte
          </label>
          <div className="field-affix">
            <input
              id="recherche-compte"
              type="search"
              placeholder="Rechercher un nom ou un email"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
            />
            <span aria-hidden="true" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}>
              <Icon name="search" size={17} />
            </span>
          </div>
        </div>

        <div className="segmented" role="group" aria-label="Filtrer par rôle">
          {FILTRES.map(([id, libelle]) => (
            <button
              key={id}
              type="button"
              className={filtre === id ? 'is-active' : undefined}
              aria-pressed={filtre === id}
              onClick={() => setFiltre(id)}
            >
              {libelle}
            </button>
          ))}
        </div>
      </div>

      {erreur && (
        <div className="notice" role="alert" style={{ marginBottom: 20 }}>
          <Icon name="alert" size={17} />
          <span>{erreur}</span>
        </div>
      )}

      {chargement ? (
        <div className="skeleton" style={{ height: 280, borderRadius: 14 }} />
      ) : comptes.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="user" size={24} />
          </span>
          <h2>Aucun compte ne correspond.</h2>
          <p>
            Essayez un autre nom, un autre email, ou revenez au filtre « Tous les
            comptes ».
          </p>
          <button
            type="button"
            className="btn-solid"
            onClick={() => {
              setSaisie('');
              setFiltre('tous');
            }}
          >
            Réinitialiser
          </button>
        </div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Compte</th>
                  <th>Email</th>
                  <th>Inscription</th>
                  <th>Rôle</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {comptes.map((compte) => {
                  const dernierAdmin = compte.role === 'admin' && meta.admins <= 1;
                  const bloque = compte.soi || dernierAdmin;
                  return (
                    <tr key={compte._id}>
                      <td>
                        <div className="user-cell">
                          <span className="avatar avatar--sm" aria-hidden="true">
                            {compte.nom
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((m) => m[0].toUpperCase())
                              .join('')}
                          </span>
                          <span>
                            {compte.nom}
                            {compte.soi && <em className="user-self">vous</em>}
                          </span>
                        </div>
                      </td>
                      <td>{compte.email}</td>
                      <td>{formatDate(compte.createdAt)}</td>
                      <td>
                        <span className={`pill${compte.role === 'admin' ? ' pill--admin' : ''}`}>
                          {compte.role === 'admin' ? 'Administrateur' : 'Membre'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn-line btn-sm${
                            compte.role === 'admin' ? ' role-demote' : ''
                          }`}
                          onClick={() => changerRole(compte)}
                          disabled={bloque || action === compte._id}
                          title={
                            compte.soi
                              ? 'Vous ne pouvez pas modifier votre propre rôle'
                              : dernierAdmin
                                ? 'Il doit rester au moins un administrateur'
                                : undefined
                          }
                        >
                          {action === compte._id
                            ? 'Modification…'
                            : compte.role === 'admin'
                              ? 'Rétrograder'
                              : 'Promouvoir'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {users.length < meta.total && (
            <div className="load-more">
              <button
                type="button"
                className="btn-line"
                onClick={() => setPage((p) => p + 1)}
                disabled={chargementPlus}
              >
                {chargementPlus ? 'Chargement…' : 'Afficher plus de comptes'}
              </button>
              <p>
                {users.length} sur {meta.total}
              </p>
            </div>
          )}
        </>
      )}

      <p className="admin-footnote">
        Le rôle est relu en base à chaque écriture : une promotion ou une
        rétrogradation prend effet immédiatement, sans reconnexion.
      </p>
    </div>
  );
}
