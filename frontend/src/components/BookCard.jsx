// Carte affichant un livre dans la grille du catalogue.

import { Link } from 'react-router-dom';

export default function BookCard({ book, onDelete }) {
  return (
    <article className="book-card">
      <div className="book-cover">
        {/* Si pas d'image, on affiche la première lettre du titre. */}
        {book.imageUrl ? (
          <img src={book.imageUrl} alt={`Couverture de ${book.title}`} />
        ) : (
          <span className="cover-placeholder">{book.title.charAt(0).toUpperCase()}</span>
        )}
      </div>

      <div className="book-card-body">
        <span className="badge">{book.genre}</span>
        <h3>{book.title}</h3>
        <p className="author">par {book.author}</p>
        <p className="price">{Number(book.price).toFixed(2)} €</p>

        <div className="card-actions">
          <Link to={`/books/${book._id}`} className="btn btn-outline btn-small">
            Détails
          </Link>
          <Link to={`/edit/${book._id}`} className="btn btn-ghost btn-small">
            Modifier
          </Link>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={() => onDelete(book._id)}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
