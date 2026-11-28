// Page détaillée d'un livre. Ici on appelle l'API directement (pas le contexte)
// pour montrer les deux approches possibles.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchBook } from '../api/books';

export default function BookDetail() {
  const { id } = useParams(); // lit le :id de la route /books/:id
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false; // évite de modifier l'état si on quitte la page avant la fin

    setLoading(true);
    fetchBook(id)
      .then((data) => {
        if (!cancelled) setBook(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]); // si l'id change, on recharge

  if (loading) return <p className="empty-state">Chargement…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!book) return <p className="empty-state">Livre introuvable.</p>;

  return (
    <article className="detail">
      <Link to="/" className="back-link">← Retour au catalogue</Link>

      <div className="detail-grid">
        <div className="detail-cover">
          {book.imageUrl ? (
            <img src={book.imageUrl} alt={`Couverture de ${book.title}`} />
          ) : (
            <span>{book.title.charAt(0).toUpperCase()}</span>
          )}
        </div>

        <div className="detail-info">
          <span className="badge">{book.genre}</span>
          <h1>{book.title}</h1>
          <p className="detail-author">par {book.author}</p>
          <p className="detail-price">{Number(book.price).toFixed(2)} €</p>
          <p className="detail-meta">Publié en {book.publishedYear}</p>

          <h2>À propos</h2>
          <p className="detail-description">{book.description}</p>

          <Link to={`/edit/${book._id}`} className="btn">Modifier ce livre</Link>
        </div>
      </div>
    </article>
  );
}
