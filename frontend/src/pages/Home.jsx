// Page catalogue : recherche, filtres, grille de livres et suppression.

import { useEffect, useState } from 'react';
import SearchBar from '../components/SearchBar.jsx';
import BookCard from '../components/BookCard.jsx';
import { useBooks } from '../context/BookContext.jsx';

export default function Home() {
  const { books, loading, error, loadBooks, removeBook } = useBooks();

  const [filters, setFilters] = useState({ search: '', genre: '', sort: 'newest' });

  // useEffect = effet de bord après rendu. Il se relance quand filters change.
  useEffect(() => {
    // Debounce : on attend 250 ms après la dernière frappe avant d'appeler l'API.
    // Évite d'envoyer une requête à chaque caractère saisi.
    const timer = setTimeout(() => loadBooks(filters), 250);

    // La fonction de nettoyage annule le timer si l'effet est relancé entre-temps.
    return () => clearTimeout(timer);
  }, [filters, loadBooks]);

  // Update immuable d'un seul champ de l'objet filters.
  function handleFilterChange(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  async function handleDelete(id) {
    // window.confirm renvoie true ou false selon le clic de l'utilisateur.
    if (!window.confirm('Supprimer ce livre définitivement ?')) return;
    try {
      await removeBook(id);
    } catch (err) {
      window.alert(`Suppression impossible : ${err.message}`);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Catalogue</h1>
          <p>{books.length} livre{books.length > 1 ? 's' : ''} disponible{books.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      <SearchBar {...filters} onChange={handleFilterChange} />

      {error && <p className="alert alert-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Chargement des livres…</p>
      ) : books.length === 0 ? (
        <p className="empty-state">Aucun livre ne correspond à votre recherche.</p>
      ) : (
        <div className="book-grid">
          {/* key aide React à identifier chaque carte lors des mises à jour. */}
          {books.map((book) => (
            <BookCard key={book._id} book={book} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </>
  );
}
