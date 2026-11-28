// État global des livres : évite de propager des props dans tous les composants.
// Pour un projet de ce niveau, le Context API suffit largement (pas besoin de Redux).

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as api from '../api/books';

// createContext(null) : valeur par défaut null -> permet de détecter un mauvais usage.
const BookContext = createContext(null);

export function BookProvider({ children }) {
  const [books, setBooks] = useState([]); // tableau de livres affichés
  const [loading, setLoading] = useState(true); // état de chargement
  const [error, setError] = useState(''); // message d'erreur éventuel

  // useCallback mémoïse la fonction : sa référence ne change pas à chaque render.
  const loadBooks = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      setBooks(await api.fetchBooks(params));
    } catch (err) {
      setError(err.message);
    } finally {
      // finally s'exécute dans TOUS les cas (succès ou erreur).
      setLoading(false);
    }
  }, []);

  // Après création, on ajoute le livre renvoyé par l'API directement dans l'état.
  // Intérêt : pas besoin de recharger toute la liste.
  const addBook = useCallback(async (data) => {
    const created = await api.createBook(data);
    setBooks((prev) => [created, ...prev]);
    return created;
  }, []);

  // map() remplace uniquement le livre modifié (immuabilité = on ne mute pas l'état).
  const editBook = useCallback(async (id, data) => {
    const updated = await api.updateBook(id, data);
    setBooks((prev) => prev.map((book) => (book._id === id ? updated : book)));
    return updated;
  }, []);

  // filter() retire le livre supprimé.
  const removeBook = useCallback(async (id) => {
    await api.deleteBook(id);
    setBooks((prev) => prev.filter((book) => book._id !== id));
  }, []);

  // useMemo évite de recréer l'objet de valeur à chaque rendu du provider.
  const value = useMemo(
    () => ({ books, loading, error, loadBooks, addBook, editBook, removeBook }),
    [books, loading, error, loadBooks, addBook, editBook, removeBook]
  );

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>;
}

// Hook personnalisé : raccourci pour consommer le contexte.
export function useBooks() {
  const ctx = useContext(BookContext);
  if (!ctx) throw new Error('useBooks doit être utilisé à l’intérieur de <BookProvider>');
  return ctx;
}
