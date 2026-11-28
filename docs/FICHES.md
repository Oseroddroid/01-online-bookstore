# Fiches de synthèse — Projet 01 : Librairie React + Express + JSON

## 1. Vue d'architecture

```mermaid
flowchart LR
    U[Utilisateur] -->|clic / saisie| R[React<br/>port 5173]
    R -->|fetch JSON| A[Express<br/>port 5001]
    A --> Rt[bookRoutes]
    Rt --> C[bookController]
    C --> V[validateBook<br/>Book.js]
    V --> D[(books.json)]
    D -->|tableau d'objets| C
    C -->|JSON| R
    R -->|setState| UI[Nouveau rendu]
```

**Les 4 couches et leur rôle :**

| Couche | Fichiers clés | Responsabilité | Ne fait PAS |
|---|---|---|---|
| Présentation | `pages/`, `components/` | Afficher, capturer les clics | Lire le fichier de données |
| État | `context/BookContext.jsx` | Mémoriser les livres, loading, erreurs | Parler HTTP directement (délégué à `api/`) |
| Client HTTP | `api/books.js` | Construire les requêtes `fetch` | Mettre à jour l'UI |
| API | `app.js`, `routes/`, `controllers/` | Valider, lire/écrire le fichier | Générer du HTML |
| Données | `models/Book.js`, `data/books.json` | Valider la structure et stocker | Connaître React |

## 2. Séquence d'une requête (GET avec recherche)

```mermaid
sequenceDiagram
    participant H as Home.jsx
    participant C as BookContext
    participant A as api/books.js
    participant E as Express
    participant Ctrl as getBooks
    participant DB as books.json

    H->>H: saisie dans SearchBar (debounce 250ms)
    H->>C: loadBooks({search:'dune',genre:'',sort:'newest'})
    C->>C: setLoading(true)
    C->>A: fetchBooks(params)
    A->>E: GET /api/books?search=dune&sort=newest
    E->>E: cors + express.json + routage
    E->>Ctrl: asyncHandler(getBooks)
    Ctrl->>DB: readBooks() puis filter() + sort()
    DB-->>Ctrl: tableau de livres
    Ctrl-->>E: res.json(books)
    E-->>A: réponse JSON
    A-->>C: tableau
    C->>C: setBooks(...) + setLoading(false)
    C-->>H: nouveau rendu
    H->>H: books.map(BookCard)
```

## 3. Modèle de données

```mermaid
erDiagram
    BOOK {
        String _id PK "24 caractères hex"
        String title "required, trim, max 120"
        String author "required, trim"
        String description "required"
        String genre "enum GENRES"
        Number price "required, min 0"
        Number publishedYear "1450 → année courante"
        String imageUrl "défaut ''"
        String createdAt "ISO, ajouté à la création"
        String updatedAt "ISO, modifié à chaque PUT"
    }
```

Stockage : un simple tableau JSON dans **`backend/data/books.json`**. Le fichier est créé au premier lancement avec 6 livres de démo, puis conservé entre les redémarrages.

## 4. Arbre des fichiers

```text
01-online-bookstore/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── data/books.json           ← les 6 livres (créé au 1er lancement)
│   ├── server.js                 ← point d'entrée
│   └── src/
│       ├── app.js                ← configuration Express
│       ├── config/db.js          ← lecture/écriture du fichier JSON
│       ├── models/Book.js        ← validations
│       ├── controllers/bookController.js  ← 5 actions CRUD
│       ├── routes/bookRoutes.js  ← 5 routes
│       ├── middleware/
│       │   ├── asyncHandler.js   ← capture les erreurs async
│       │   └── errorMiddleware.js← 404 + erreurs JSON
│       └── utils/seed.js         ← 6 livres de démo
└── frontend/
    ├── package.json
    ├── index.html                ← div#root
    ├── vite.config.js
    ├── .env.example
    └── src/
        ├── main.jsx              ← montage React
        ├── App.jsx               ← routes
        ├── styles.css
        ├── api/books.js          ← fetch
        ├── context/BookContext.jsx ← état global
        ├── components/
        │   ├── Navbar.jsx
        │   ├── SearchBar.jsx
        │   ├── BookCard.jsx
        │   └── BookForm.jsx
        └── pages/
            ├── Home.jsx
            ├── BookDetail.jsx
            ├── BookFormPage.jsx
            └── NotFound.jsx
```

## 5. Les 5 routes de l'API (à apprendre par cœur)

| Verbe | URL | Action | Code succès | Code d'erreur typique |
|---|---|---|---|---|
| GET | `/api/books` | Lister + search + genre + sort | 200 | 500 |
| GET | `/api/books/:id` | Lire un livre | 200 | 400 (id invalide), 404 |
| POST | `/api/books` | Créer | 201 | 400 (validation) |
| PUT | `/api/books/:id` | Modifier | 200 | 400, 404 |
| DELETE | `/api/books/:id` | Supprimer | 200 | 400, 404 |

Codes HTTP utiles :

| Code | Nom | Quand ? |
|---|---|---|
| 200 | OK | Lecture ou modification réussie |
| 201 | Created | Ressource créée (POST) |
| 204 | No Content | Succès sans corps (pas utilisé ici) |
| 400 | Bad Request | Entrée invalide (id, validation) |
| 404 | Not Found | Route ou ressource introuvable |
| 409 | Conflict | Doublon / violation d'unicité (non utilisé ici : pas d'index unique dans le JSON) |
| 500 | Internal Server Error | Erreur non prévue |

## 6. Les hooks React vus dans ce projet

| Hook | Rôle | Exemple ici |
|---|---|---|
| `useState` | Stocker une valeur locale | `books`, `loading`, `filters`, `form` |
| `useEffect` | Effet après rendu | charger les livres quand `filters` change |
| `useCallback` | Mémoïser une fonction | `loadBooks` (évite boucle dans `useEffect`) |
| `useMemo` | Mémoïser une valeur calculée | l'objet `value` du contexte |
| `useContext` | Lire un contexte | `useBooks()` |
| `useParams` | Lire les paramètres d'URL | `:id` |
| `useNavigate` | Rediriger en code | retour au catalogue après sauvegarde |

Règle : `useEffect` avec tableau de dépendances `[a, b]` se relance quand `a` ou `b` change.

## 7. Trois patterns à retenir

### a) Mise à jour immuable de l'état
```js
// ✅ correct
setBooks(prev => prev.map(b => b._id === id ? updated : b));
// ❌ faux
books.find(b => b._id === id).title = updated.title; // mutation directe
```

### b) Gestion centralisée des erreurs (backend)
```js
// contrôleur : pas de try/catch
export async function getBooks(req, res) { ... }
// route : on enveloppe
router.get('/', asyncHandler(getBooks));
// middleware final : une seule réponse d'erreur
app.use(errorHandler);
```

### c) Composant contrôlé (frontend)
```jsx
<input value={form.title} onChange={handleChange} name="title" />
// La valeur vient de l'état, l'état est mis à jour par l'événement.
```

## 8. Pièges classiques (et leur symptôme)

| Erreur | Symptôme | Correction |
|---|---|---|
| `dotenv.config()` après `app.listen()` | `PORT` toujours à 5001 | Appeler `config()` en premier |
| Middlewares d'erreur avant les routes | Toutes les requêtes → 404 | Les mettre en fin de `app.js` |
| Ordre des spreads inversé `{ ...clean, ...ancien }` | La réponse contient l'ancienne version | Mettre `...clean` **après** `...books[index]` |
| `validateBook` oublié dans `updateBook` | Prix négatif accepté en UPDATE | Appeler `validateBook(req.body, { partial: true })` |
| `writeBooks` oublié | La réponse est correcte mais rien n'est sauvegardé | Réécrire le fichier après chaque modification |
| `useEffect` sans tableau ni nettoyage | Requêtes en boucle | `[filters, loadBooks]` + `clearTimeout` |
| `useCallback` oublié sur `loadBooks` | Boucle de rechargement | Mémoïser la fonction |
| `JSON.stringify` oublié | Backend reçoit `[object Object]` | Convertir le corps |
| `Content-Type` absent | `req.body` = `undefined` | Header + `express.json()` |
| CORS oublié | Erreur dans la console du navigateur | `app.use(cors(...))` |
| `key` manquant dans `.map()` | Warning React, UI qui clignote | `key={book._id}` |

## 9. Méthode pour réécrire sans regarder

1. **Dessine** l'architecture sur papier (les 4 couches + le sens des flèches).
2. **Écris le modèle** `Book.js` en premier : c'est le contrat de tout le projet.
3. **Écris les 5 contrôleurs** dans cet ordre : `getBooks`, `getBookById`, `createBook`, `updateBook`, `deleteBook`.
4. **Écris les routes** : 5 lignes, aucune logique dedans.
5. **Écris `app.js`** en respectant l'ordre : cors → json → health → books → 404 → erreurs.
6. **Écris `server.js`** : config → await connectDB → listen.
7. **Côté frontend** : `main.jsx` → `App.jsx` → `api/books.js` → `BookContext.jsx` → composants → pages → CSS.
8. **Vérifie** avec l'examen (`docs/EXAMEN.md`) sans consulter `CORRIGE.md`.

> Astuce : si tu bloques sur une ligne, relis **l'explication** dans `GUIDE.md`, pas le code. Puis recopie de mémoire.

## 10. Vocabulaire à placer dans une explication orale

- **Persistance** : capacité à conserver les données entre deux exécutions (ici, le fichier JSON).
- **CRUD** : Create, Read, Update, Delete.
- **Middleware** : fonction qui s'exécute entre la requête et la réponse.
- **Routeur** : objet qui associe méthode HTTP + chemin à un contrôleur.
- **Debounce** : retarder l'exécution jusqu'à ce que l'activité s'arrête.
- **État contrôlé** : valeur d'un champ détenue par React, pas par le DOM.
- **Immuabilité** : remplacer l'état plutôt que le modifier sur place.
- **CORS** : mécanisme de sécurité du navigateur entre deux origines différentes.
- **Import dynamique** : `await import(...)` chargé seulement au besoin.
