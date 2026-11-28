# Corrigé — Examen Projet 01

> À n'ouvrir **qu'après** avoir tenté l'examen sans regarder le code.

---

## Partie A — Compréhension

**1.** `dotenv.config()` lit le fichier `.env` et remplit `process.env`. S'il est appelé après, `process.env.PORT` est encore vide au moment où `app.listen()` le lit, et le serveur écouterait sur le mauvais port.

**2.** `400 Bad Request` = la requête est mal formée (ex. id `123`, prix négatif). `404 Not Found` = la requête est correcte mais la ressource n'existe pas (ex. `/api/books/<id valide mais inexistant>`).

**3.** Express exécute les middlewares dans l'ordre. Si `notFound` arrive avant les routes, il intercepte **toutes** les requêtes et renvoie 404 avant que le routeur ne soit atteint.

**4.** `asyncHandler` enveloppe un contrôleur async, attrape le rejet de sa Promise et appelle `next(err)`. Express 4 ne capture pas automatiquement les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier resterait non gérée.

**5.** L'étalement se fait de gauche à droite : `...clean` doit venir **après** `...books[index]`, sinon les anciennes valeurs écrasent les nouvelles et la réponse contient l'ancien livre. `updatedAt` est ajouté après pour ne pas être écrasé. `_id` et `createdAt` restent intacts car `clean` ne les contient pas.

**6.** En PUT, le formulaire n'envoie parfois qu'un seul champ. Avec `partial: true`, `validateBook` ignore les champs absents au lieu de les déclarer obligatoires ; il valide uniquement ceux qui sont envoyés.

**7.** On passe la recherche et le titre/auteur en minuscules avec `toLocaleLowerCase()`, puis on utilise `.includes(needle)`. C'est l'équivalent de `$regex` + `$options: 'i'` : recherche partielle, insensible à la casse et aux accents.

**8.** `Number('')` renvoie `0`. Sans ce test, un prix vide serait accepté comme un prix de 0 € au lieu d'être refusé comme champ obligatoire.

**9.** `--watch` (Node) redémarre **tout le processus** backend à chaque changement. Le HMR de Vite remplace uniquement le module modifié dans le navigateur, sans perdre l'état de l'application.

**10.** Le frontend utilise `book._id` dans ses liens et son `key`. Garder le format 24 hex évite de modifier une seule ligne du frontend ; `randomBytes(12).toString('hex')` produit exactement 24 caractères.

---

## Partie B — Prédiction

**11.** Statut **400**. `validateBook` collecte deux erreurs et `errorHandler` concatène les messages :
`Le titre est obligatoire | Le prix ne peut pas être négatif`
Format de réponse : `{ success: false, status: 400, message: "..." }`.

**12.** Statut **400**, message `Identifiant invalide`. `ID_PATTERN.test('123')` renvoie `false` (il faut 24 caractères hexadécimaux). Le contrôleur court-circuite avant la lecture du fichier, donc ce n'est pas un 404.

**13.** Le navigateur bloque la réponse avec une erreur du type :
`Access to fetch at 'http://localhost:5001/...' from origin 'http://localhost:5173' has been blocked by CORS policy`.
La requête peut atteindre le serveur, mais `fetch` rejette la Promise : le frontend affiche l'erreur et aucun livre n'apparaît.

**14.** `fetch` utilise ses valeurs par défaut : méthode `GET`, pas de corps. Donc `createBook`, `updateBook` et `deleteBook` enverraient tous des **GET** : le backend renverrait la liste des livres au lieu d'effectuer l'action.

---

## Partie C — Écriture de mémoire

### 15. Validation `Book.js`

```js
export const GENRES = ['Fiction', 'Non-fiction', 'Science', 'Histoire', 'Fantastique', 'Autre'];

export function validateBook(input, { partial = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};
  const has = (name) => Object.hasOwn(source, name);

  if (!has('title')) {
    if (!partial) errors.title = { message: 'Le titre est obligatoire' };
  } else if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.title = { message: 'Le titre est obligatoire' };
  } else if (source.title.trim().length > 120) {
    errors.title = { message: 'Le titre ne peut pas dépasser 120 caractères' };
  } else {
    clean.title = source.title.trim();
  }

  // author et description : même structure que title
  if (!has('author')) {
    if (!partial) errors.author = { message: "L'auteur est obligatoire" };
  } else if (typeof source.author !== 'string' || !source.author.trim()) {
    errors.author = { message: "L'auteur est obligatoire" };
  } else {
    clean.author = source.author.trim();
  }

  if (!has('description')) {
    if (!partial) errors.description = { message: 'La description est obligatoire' };
  } else if (typeof source.description !== 'string' || !source.description.trim()) {
    errors.description = { message: 'La description est obligatoire' };
  } else {
    clean.description = source.description.trim();
  }

  if (!has('genre')) {
    if (!partial) clean.genre = 'Autre';
  } else if (!GENRES.includes(source.genre)) {
    errors.genre = { message: `Genre invalide : '${source.genre}'` };
  } else {
    clean.genre = source.genre;
  }

  if (!has('price')) {
    if (!partial) errors.price = { message: 'Le prix est obligatoire' };
  } else {
    const price = Number(source.price);
    if (source.price === '' || source.price === null || Number.isNaN(price)) {
      errors.price = { message: 'Le prix est obligatoire' };
    } else if (price < 0) {
      errors.price = { message: 'Le prix ne peut pas être négatif' };
    } else {
      clean.price = price;
    }
  }

  if (has('publishedYear')) {
    const year = Number(source.publishedYear);
    if (!Number.isInteger(year) || year < 1450 || year > new Date().getFullYear()) {
      errors.publishedYear = { message: "L'année est invalide" };
    } else {
      clean.publishedYear = year;
    }
  }

  if (!has('imageUrl')) {
    if (!partial) clean.imageUrl = '';
  } else if (typeof source.imageUrl !== 'string') {
    errors.imageUrl = { message: "L'URL de l'image doit être une chaîne" };
  } else {
    clean.imageUrl = source.imageUrl.trim();
  }

  if (Object.keys(errors).length > 0) {
    const error = new Error('Données invalides');
    error.name = 'ValidationError';
    error.status = 400;
    error.errors = errors;
    throw error;
  }

  return clean;
}
```

### 16. Contrôleur `getBooks`

```js
export async function getBooks(req, res) {
  const { search = '', genre = '', sort = 'newest' } = req.query;
  let books = await readBooks();

  if (search.trim()) {
    const needle = search.trim().toLocaleLowerCase();
    books = books.filter(
      (book) =>
        book.title.toLocaleLowerCase().includes(needle) ||
        book.author.toLocaleLowerCase().includes(needle)
    );
  }

  if (genre) books = books.filter((book) => book.genre === genre);

  const sorters = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title, 'fr'),
  };
  books.sort(sorters[sort] || sorters.newest);

  res.status(200).json(books);
}
```

### 17. `useEffect` avec debounce

```jsx
useEffect(() => {
  const timer = setTimeout(() => loadBooks(filters), 250);
  return () => clearTimeout(timer);
}, [filters, loadBooks]);
```

Points clés : `setTimeout`, délai 250 ms, `clearTimeout` dans la fonction de retour, dépendances `[filters, loadBooks]`.

### 18. Fonction `request`

```js
async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}
```

---

## Partie D — Débogage

**19.** Deux causes possibles :
- `loadBooks` n'est pas mémoïsé avec `useCallback`. Sa référence change à chaque rendu, donc le `useEffect` se relance immédiatement, remet `loading` à `true` en boucle. → l'entourer de `useCallback(..., [])`.
- `setLoading(false)` est placé dans le `try` après l'`await` au lieu d'être dans `finally` : en cas d'erreur, il n'est jamais exécuté. → le déplacer dans `finally`.
- (Autre cause recevable : le backend n'est pas démarré ou le port est erroné.)

**20.** La ligne fautive est `await writeBooks([book])` : on n'écrit que le nouveau livre. Il faut écrire le tableau complet :
```js
const books = await readBooks();
books.push(book);
await writeBooks(books);
```

**21.** Les prix ont été inscrits comme chaînes directement dans le JSON. JavaScript compare alors les chaînes caractère par caractère : `'100' < '20'`. Il faut stocker des nombres (passer par `validateBook`, qui fait `Number(...)`), puis éventuellement réparer le fichier à la main.

**22.** Il manque la mise à jour optimiste de l'état dans `addBook` :
```js
setBooks((prev) => [created, ...prev]);
```
Sans elle, le livre est bien créé dans le fichier mais n'apparaît pas avant un rechargement de la page.

---

## Partie E — Explication orale

**23.** Trajet attendu (citation d'au moins 6 fichiers) :

1. L'utilisateur tape dans `SearchBar.jsx` → `onChange(name, value)` remonte à `Home.jsx`.
2. `Home.jsx` met à jour `filters` → `useEffect` avec debounce 250 ms appelle `loadBooks(filters)` du `BookContext.jsx`.
3. `BookContext.jsx` passe `true` à `setLoading`, puis appelle `fetchBooks(params)` de `api/books.js`.
4. `api/books.js` construit `GET /api/books?search=dune&sort=newest` avec `fetch` et les headers JSON.
5. `app.js` applique `cors` et `express.json()`, puis transmet à `bookRoutes.js` monté sur `/api/books`.
6. `bookRoutes.js` appelle `getBooks` via `asyncHandler.js`.
7. `bookController.js` lit `books.json` avec `readBooks()`, filtre avec `filter()`, trie avec `sort()`.
8. `res.status(200).json(books)` renvoie le tableau.
9. `api/books.js` parse le JSON → `BookContext.jsx` fait `setBooks(...)` et `setLoading(false)`.
10. `Home.jsx` se re-rend, mappe `BookCard.jsx` pour afficher la grille.

Points bonus : mentionner `notFound`/`errorHandler` en fin de chaîne et le nettoyage `clearTimeout`.

---

## Barème de décision

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet 02 |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §9 |
