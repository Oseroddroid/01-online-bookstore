// Contrôleurs = logique métier de l'API.
// Chaque fonction reçoit (req, res) et renvoie une réponse JSON.
// Les erreurs ne sont pas attrapées ici : c'est asyncHandler qui les transmet au middleware.

import { randomBytes } from 'node:crypto'; // génère des octets aléatoires (pour les identifiants)
import { readBooks, writeBooks } from '../config/db.js';
import { validateBook } from '../models/Book.js';

// On garde le format d'un identifiant MongoDB (24 caractères hexadécimaux)
// pour que le frontend, qui utilise book._id, n'ait rien à changer.
const ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const newId = () => randomBytes(12).toString('hex'); // 12 octets = 24 caractères hex

// GET /api/books -> liste (avec recherche, filtre genre et tri)
export async function getBooks(req, res) {
  // req.query contient les paramètres après "?" : ?search=...&genre=...&sort=...
  const { search = '', genre = '', sort = 'newest' } = req.query;
  let books = await readBooks();

  // Recherche insensible à la casse sur le titre OU l'auteur.
  if (search.trim()) {
    const needle = search.trim().toLocaleLowerCase();
    books = books.filter(
      (book) =>
        book.title.toLocaleLowerCase().includes(needle) ||
        book.author.toLocaleLowerCase().includes(needle)
    );
  }

  // Filtre exact sur le genre.
  if (genre) {
    books = books.filter((book) => book.genre === genre);
  }

  // On transforme un mot lisible en fonction de comparaison pour Array.sort().
  // sort() attend un nombre négatif (a avant b), positif (b avant a) ou 0.
  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title, 'fr'),
  };
  books.sort(sorters[sort] || sorters.newest); // valeur par défaut sécurisée

  res.status(200).json(books);
}

// GET /api/books/:id -> un livre
export async function getBookById(req, res) {
  const { id } = req.params; // paramètre dynamique de l'URL

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const books = await readBooks();
  const book = books.find((item) => item._id === id);
  if (!book) return res.status(404).json({ message: 'Livre introuvable' });

  res.status(200).json(book);
}

// POST /api/books -> création (req.body vient de express.json())
export async function createBook(req, res) {
  const clean = validateBook(req.body); // lève une ValidationError si une règle n'est pas respectée
  const now = new Date().toISOString();

  const book = {
    _id: newId(),
    ...clean, // étale les champs validés (title, author, ...)
    createdAt: now,
    updatedAt: now,
  };

  const books = await readBooks();
  books.push(book); // on ajoute à la fin du tableau
  await writeBooks(books); // on réécrit tout le fichier

  res.status(201).json(book); // 201 = Created
}

// PUT /api/books/:id -> mise à jour partielle
export async function updateBook(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const books = await readBooks();
  const index = books.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Livre introuvable' });

  const clean = validateBook(req.body, { partial: true });
  // L'ordre de l'étalement est important : clean écrase les anciennes valeurs,
  // mais _id et createdAt restent intacts puisqu'ils ne sont pas dans clean.
  const updated = {
    ...books[index],
    ...clean,
    updatedAt: new Date().toISOString(),
  };

  books[index] = updated;
  await writeBooks(books);

  res.status(200).json(updated);
}

// DELETE /api/books/:id -> suppression
export async function deleteBook(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const books = await readBooks();
  const index = books.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Livre introuvable' });

  books.splice(index, 1); // retire 1 élément à la position index
  await writeBooks(books);

  res.status(200).json({ success: true, id });
}
