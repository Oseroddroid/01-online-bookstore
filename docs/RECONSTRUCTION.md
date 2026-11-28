# Reconstruction à trous — Projet 01

Exercice : recopie chaque fichier dans `reconstruction/` **sans regarder le code original**.
Les troux `[...]` sont des indices. Si tu bloques, lis l'explication correspondante dans `GUIDE.md`, puis réécris.

---

## 1. Validation — `backend/src/models/Book.js`

```js
export const GENRES = ['Fiction', 'Non-fiction', 'Science', 'Histoire', 'Fantastique', 'Autre'];

export function validateBook(input, { partial = [...] } = {}) {
  const source = input && typeof input === 'object' ? input : [...];
  const errors = [...];
  const clean = [...];
  const has = (name) => Object.hasOwn(source, name);

  // title : absent autorisé en partial, sinon chaîne non vide et ≤ 120 caractères
  // author, description : même principe
  // genre : défaut 'Autre', sinon GENRES.includes(...)
  // price : Number(...), obligatoire, ≥ 0, attention à la chaîne vide
  // publishedYear : Number.isInteger, entre 1450 et new Date().getFullYear()
  // imageUrl : défaut ''

  if (Object.keys(errors).length > 0) {
    const error = new Error('Données invalides');
    error.name = [...];
    error.status = [...];
    error.errors = [...];
    throw error;
  }
  return [...];
}
```

## 2. Contrôleur — `backend/src/controllers/bookController.js`

```js
import { randomBytes } from 'node:crypto';
import { readBooks, writeBooks } from '../config/db.js';
import { validateBook } from '../models/Book.js';

const ID_PATTERN = /[...]/;
const newId = () => randomBytes(12).toString('hex');

export async function getBooks(req, res) {
  const { search = '', genre = '', sort = 'newest' } = [...];
  let books = await [...];

  if (search.trim()) {
    const needle = search.trim().[...]();
    books = books.filter((book) =>
      book.title.toLocaleLowerCase().includes(needle) ||
      book.author.toLocaleLowerCase().includes(needle)
    );
  }
  if (genre) books = books.filter((book) => [...]);

  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    priceAsc: [...],
    priceDesc: [...],
    title: [...],
  };
  books.sort(sorters[sort] || [...]);

  res.status(200).json(books);
}

export async function getBookById(req, res) {
  const { id } = [...];
  if (!ID_PATTERN.test(id)) return res.status(...).json(...);
  const books = await readBooks();
  const book = books.find((item) => item._id === id);
  if (!book) return res.status(...).json(...);
  res.status(200).json(book);
}
```

Complète ensuite `createBook` (validateBook + `_id` + 2 timestamps + `push` + `writeBooks`), `updateBook` (`findIndex` + `validateBook(..., { partial: true })` + `{ ...ancien, ...clean, updatedAt }`) et `deleteBook` (`splice`).

## 3. Middleware d'erreur — `backend/src/middleware/errorMiddleware.js`

```js
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = [...];
  next([...]);
}

export function errorHandler(err, req, res, next) {
  let status = err.status || [...];
  let message = err.message || 'Erreur serveur';

  if (err.name === 'ValidationError') { status = ...; message = ...; }

  res.status(status).json({ success: [...], status, message });
}
```

## 4. Application Express — `backend/src/app.js`

Ordre à respecter (écris les 7 lignes) :

```text
1. const app = express()
2. app.use(cors(...))
3. app.use(express.json())
4. app.get('/api/health', ...)
5. app.use('/api/books', bookRoutes)
6. app.use(notFound)
7. app.use(errorHandler)
```

## 5. Client HTTP — `frontend/src/api/books.js`

```js
const BASE_URL = import.meta.env.VITE_API_URL || '[...]';

async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    [...options],
    headers: { 'Content-Type': 'application/json', ...(options.headers || [...]) },
  });
  const data = response.status === 204 ? null : await response.[...]();
  if (!response.ok) throw new Error(data?.[...] || `Erreur HTTP ${response.status}`);
  return data;
}

export function fetchBooks(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => [...])
  ).toString();
  return request(query ? `?${query}` : '');
}
```

## 6. Contexte — `frontend/src/context/BookContext.jsx`

```js
const loadBooks = useCallback(async (params = {}) => {
  setLoading([...]);
  setError([...]);
  try { setBooks(await api.fetchBooks(params)); }
  catch (err) { setError([...]); }
  finally { setLoading([...]); }
}, [...] );

const addBook = useCallback(async (data) => {
  const created = await api.createBook(data);
  setBooks((prev) => [...]);
  return created;
}, []);

const editBook = useCallback(async (id, data) => {
  const updated = await api.updateBook(id, data);
  setBooks((prev) => prev.map((book) => book._id === id ? [...] : book));
  return updated;
}, []);

const removeBook = useCallback(async (id) => {
  await api.deleteBook(id);
  setBooks((prev) => prev.filter((book) => [...]));
}, []);
```

## 7. Debounce — `frontend/src/pages/Home.jsx`

```js
useEffect(() => {
  const timer = setTimeout(() => [...], 250);
  return () => [...];
}, [filters, loadBooks]);
```

---

## Vérification finale

Quand tu as terminé, relis `EXAMEN.md` et réponds sans regarder ni le projet original ni ta reconstruction. C'est seulement là que tu pourras considérer le projet 01 comme terminé.
