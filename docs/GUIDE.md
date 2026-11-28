# Guide ligne par ligne — Projet 01 : Librairie en ligne (React + Express + JSON)

> Objectif : après avoir lu ce guide, tu dois pouvoir refermer le fichier et **réécrire le projet** puis expliquer chaque instruction à l'oral.
> Convention utilisée dans les tableaux : `Code` = la ligne exacte, `Explication` = ce qu'elle fait et **pourquoi elle est là**.

---

## 0. Comprendre le flux complet avant de lire le code

```text
Navigateur (React, port 5173)
   │  fetch("http://localhost:5001/api/books?search=dune")
   ▼
Express (port 5001)  →  route  →  contrôleur  →  fichier books.json
   ▲                                                  │
   └────────────────── JSON ───────────────────────────┘
```

Ordre d'exécution d'une requête `GET /api/books` :

1. `server.js` a ouvert le fichier JSON puis démarré Express.
2. `app.js` applique **cors**, puis **express.json()**, puis cherche une route.
3. `app.use('/api/books', bookRoutes)` transmet la suite à `bookRoutes.js`.
4. `router.route('/').get(asyncHandler(getBooks))` appelle le contrôleur.
5. `getBooks()` lit le fichier, filtre avec `filter()`, trie avec `sort()`.
6. Le tableau JSON repasse par `res.json()` → `fetch()` → `setBooks()` dans React.
7. React recalcule le rendu et affiche les cartes.

**Règle d'or :** le frontend ne touche JAMAIS au fichier de données. Il ne parle qu'à l'API HTTP.

---

# PARTIE BACKEND

## `backend/package.json`

| Code | Explication |
|---|---|
| `"type": "module"` | Active les `import`/`export` natifs de Node. Sans ça, il faudrait utiliser `require()`. |
| `"dev": "node --watch server.js"` | `--watch` redémarre automatiquement le serveur à chaque modification de fichier. |
| `"seed": "node src/utils/seed.js"` | Script explicite pour remplir la base manuellement si besoin. |
| `"express": "^4.21.2"` | Serveur HTTP + routage + middlewares. Le `^` autorise les mises à jour mineures. |
| `"cors": "^2.8.5"` | Autorise le navigateur à appeler un autre port (5173 → 5001). |
| `"dotenv": "^16.6.1"` | Lit le `.env` et injecte les valeurs dans `process.env`. |

> Il n'y a **que 3 dépendances**. `fs`, `path`, `url` et `crypto` sont des modules intégrés à Node : rien à installer, aucun binaire à télécharger.
| `"engines": { "node": ">=20" }` | Documente la version minimale de Node requise. |

## `backend/.env.example`

| Code | Explication |
|---|---|
| `PORT=5001` | Port d'écoute du backend. En production, il est souvent fourni par l'hébergeur. |
| `CORS_ORIGIN=http://localhost:5173` | Origine autorisée par CORS (l'URL du frontend Vite). |
| Commentaire sur `books.json` | Les données sont dans `backend/data/books.json`, créé automatiquement au premier lancement. |

> Le fichier s'appelle `.env.example` et non `.env` car `.env` contient des secrets et ne doit pas être versionné.

## `backend/server.js`

| Code | Explication |
|---|---|
| `import dotenv from 'dotenv'` | Importe la librairie de lecture du fichier `.env`. |
| `import app from './src/app.js'` | Récupère l'application Express déjà configurée. Cette séparation permet de tester `app` sans ouvrir de port. |
| `import { connectDB } from './src/config/db.js'` | Importe la fonction d'ouverture du stockage JSON. |
| `dotenv.config()` | **Doit être appelé avant** de lire `process.env`, sinon les valeurs ne sont pas encore chargées. |
| `const PORT = process.env.PORT \|\| 5001` | Prend la valeur du `.env`, sinon 5001. `\|\|` = « ou » logique avec valeur de repli. |
| `await connectDB()` | Bloque le démarrage jusqu'à ce que le fichier de données soit prêt et rempli. `await` exige un `import` de module (d'où `type: module`). |
| `app.listen(PORT, () => {...})` | Ouvre le port HTTP et exécute le callback une fois le serveur prêt. |
| `console.log(...)` | Confirmation visuelle dans le terminal (indispensable en développement). |

## `backend/src/app.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Importe le framework. |
| `import cors from 'cors'` | Importe le middleware CORS. |
| `import bookRoutes from './routes/bookRoutes.js'` | Importe le routeur dédié aux livres. |
| `import { notFound, errorHandler } from ...` | Importe les deux middlewares de fin de chaîne. |
| `const app = express()` | Crée l'application : c'est une fonction middleware que l'on configure avec `.use()`. |
| `app.use(cors({...}))` | Ajoute les en-têtes `Access-Control-Allow-Origin` nécessaires au navigateur. Sans ça : erreur « CORS policy ». |
| `methods: [...]` | Liste des verbes HTTP autorisés depuis le frontend. |
| `allowedHeaders: ['Content-Type']` | Autorise l'en-tête utilisé par `fetch` pour envoyer du JSON. |
| `app.use(express.json())` | Lit le corps de la requête, parse le JSON et remplit `req.body`. |
| `app.get('/api/health', ...)` | Route de santé : retourne `{ ok: true }`. Sert à vérifier rapidement que l'API répond. |
| `res.status(200).json({...})` | Code 200 + réponse JSON. `.json()` pose aussi le header `Content-Type: application/json`. |
| `app.use('/api/books', bookRoutes)` | **Montage** : toutes les routes du routeur sont préfixées par `/api/books`. |
| `app.use(notFound)` | Après toutes les routes : si rien n'a répondu, on fabrique une erreur 404. |
| `app.use(errorHandler)` | Attrape toutes les erreurs transmises avec `next(err)` et renvoie un JSON propre. |
| `export default app` | Rend l'app importable par `server.js`. |

⚠️ **Ordre crucial** : si `notFound` était placé avant les routes, *toutes* les requêtes donneraient 404.

## `backend/src/config/db.js`

| Code | Explication |
|---|---|
| `import fs from 'node:fs/promises'` | API fichiers de Node, version Promise : toutes les méthodes sont `async`. Préfixe `node:` = module intégré. |
| `import path from 'node:path'` | Construit un chemin compatible avec tous les systèmes. |
| `import { fileURLToPath } from 'node:url'` | Transforme `import.meta.url` (une URL) en chemin disque. |
| `const currentDir = path.dirname(fileURLToPath(import.meta.url))` | En module ES, `__dirname` n'existe pas : on le recalcule. Ici = `backend/src/config`. |
| `export const DATA_FILE = path.resolve(currentDir, '../../data/books.json')` | `..` deux fois remonte dans `backend/`, puis on descend dans `data/`. `path.resolve` donne un chemin absolu. |
| `export async function connectDB()` | Prépare le fichier avant d'accepter des requêtes. |
| `await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })` | Crée le dossier `data/` s'il manque. `recursive` évite une erreur s'il existe déjà (équivalent de `mkdir -p`). |
| `try { await fs.access(DATA_FILE) } catch { ... }` | `access()` réussit si le fichier existe ; sinon elle jette une erreur qu'on attrape pour le créer. |
| `await fs.writeFile(DATA_FILE, '[]\n', 'utf8')` | Premier lancement : on écrit un tableau JSON vide. |
| `const { seedBooks } = await import('../utils/seed.js')` | **Import dynamique** : on charge le seed seulement ici, ce qui évite un cycle `db.js → seed.js → db.js`. |
| `await seedBooks()` | Remplit le fichier avec 6 livres s'il est vide. |
| `export async function readBooks()` | `fs.readFile` lit le texte, `JSON.parse` le transforme en tableau d'objets. |
| `export async function writeBooks(books)` | `JSON.stringify(books, null, 2)` formate le tableau en texte indenté, puis on écrase le fichier. |
| `export async function disconnectDB()` | Rien à fermer : un fichier n'a pas de connexion à libérer (contrairement à une base). |

## `backend/src/models/Book.js`

| Code | Explication |
|---|---|
| `export const GENRES = [...]` | Liste fermée. `export` permet de la réutiliser. Elle garantit l'intégrité des données. |
| `const CURRENT_YEAR = new Date().getFullYear()` | Calculée au chargement : la borne reste correcte chaque année. |
| `function makeValidationError(errors)` | Fabrique une erreur avec `name = 'ValidationError'` et `status = 400` : c'est le format reconnu par `errorMiddleware`. |
| `error.errors = errors` | Objet `{ champ: { message } }` ; le middleware en extrait tous les messages. |
| `export function validateBook(input, { partial = false } = {})` | Valide et nettoie les données. `partial: true` = PUT, on ne vérifie que les champs envoyés. |
| `const source = input && typeof input === 'object' ? input : {}` | Protection : si `req.body` est absent ou n'est pas un objet, on part de `{}` au lieu de planter. |
| `const errors = {}` / `const clean = {}` | On collecte toutes les erreurs, et on construit un objet propre. |
| `const has = (name) => Object.hasOwn(source, name)` | Distingue « champ absent » de « champ présent mais vide ». |
| `if (!has('title')) { if (!partial) errors.title = ... }` | En création le champ est obligatoire ; en mise à jour on l'ignore s'il n'est pas envoyé. |
| `typeof source.title !== 'string' \|\| !source.title.trim()` | Refuse un non-texte ou une chaîne faite d'espaces. Le `trim()` sert aussi à nettoyer. |
| `source.title.trim().length > 120` | Limite le nombre de caractères (ex-`maxlength`). |
| `GENRES.includes(source.genre)` | Ex-`enum` : la valeur doit appartenir à la liste. |
| `clean.genre = 'Autre'` | Ex-`default` : valeur utilisée si le champ est absent en création. |
| `const price = Number(source.price)` | Conversion : un champ de formulaur envoie `"22.5"` (chaîne), on veut un nombre. |
| `source.price === '' \|\| Number.isNaN(price)` | `Number('')` vaut 0 : il faut tester la chaîne vide avant, sinon un prix vide passerait. |
| `price < 0` | Ex-`min` : refuse un prix négatif. |
| `!Number.isInteger(year)` / `year < 1450` / `year > CURRENT_YEAR` | Ex-`min`/`max` de l'année. |
| `clean.imageUrl = ''` | Ex-`default` : une chaîne vide est plus simple à tester que `null`. |
| `if (Object.keys(errors).length > 0) throw makeValidationError(errors)` | S'il y a au moins une erreur, on jette : `asyncHandler` s'en charge. |
| `return clean` | Renvoie uniquement les champs autorisés et nettoyés — les champs injectés par un attaquant sont écartés. |
| `createdAt` / `updatedAt` | Plus générés ici : c'est le contrôleur qui les ajoute au moment de l'écriture (ex-`timestamps`). |

## `backend/src/controllers/bookController.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Module intégré : génère des octets aléatoires pour les identifiants. |
| `import { readBooks, writeBooks } from '../config/db.js'` | Accès au fichier JSON. |
| `import { validateBook } from '../models/Book.js'` | Contrat de validation des données. |
| `const ID_PATTERN = /^[0-9a-fA-F]{24}$/` | On garde le format d'un ObjectId MongoDB (24 hex) pour que le frontend n'ait rien à changer. |
| `const newId = () => randomBytes(12).toString('hex')` | 12 octets = 24 caractères hexadécimaux. |
| `const { search = '', genre = '', sort = 'newest' } = req.query` | Destructuration avec valeurs par défaut : `req.query` vient de l'URL (`?search=dune`). |
| `let books = await readBooks()` | On charge tout le fichier dans un tableau. |
| `if (search.trim())` | On n'ajoute le filtre que si l'utilisateur a réellement saisi quelque chose. |
| `const needle = search.trim().toLocaleLowerCase()` | On passe en minuscules pour une recherche insensible à la casse. `toLocaleLowerCase` gère les accents. |
| `books.filter(book => book.title... \|\| book.author...)` | `filter()` garde les livres dont le titre **ou** l'auteur contient la recherche (ex-`$or` + `$regex`). `includes()` = recherche partielle. |
| `books.filter(book => book.genre === genre)` | Filtre d'égalité exact, ajouté seulement si un genre est choisi. |
| `const sorters = {...}` | Dictionnaire de fonctions de comparaison pour `Array.sort()` (ex-`sortMap`). |
| `(a, b) => new Date(b.createdAt) - new Date(a.createdAt)` | `sort()` attend un nombre : négatif = `a` avant `b`. Ici, le plus récent d'abord. |
| `a.title.localeCompare(b.title, 'fr')` | Tri alphabétique avec les règles de la langue française. |
| `books.sort(sorters[sort] \|\| sorters.newest)` | Repli sécurisé si `sort` contient une valeur inconnue. |
| `res.status(200).json(books)` | Renvoie le tableau au client. |
| `const { id } = req.params` | Lit le segment dynamique de l'URL `/api/books/:id`. |
| `if (!ID_PATTERN.test(id))` | Ex-`ObjectId.isValid()` : un id mal formé donne 400 avant toute recherche. |
| `return res.status(400).json(...)` | `return` important : il arrête la fonction ici. |
| `books.find(item => item._id === id)` | Parcourt le tableau et renvoie le premier livre correspondant. |
| `if (!book) return res.status(404)...` | 404 = ressource introuvable (différent de 400 = requête mal formée). |
| `const clean = validateBook(req.body)` | Lève une `ValidationError` si une règle n'est pas respectée (ex-validation Mongoose). |
| `const now = new Date().toISOString()` | Horodatage au format ISO, utilisé pour `createdAt` et `updatedAt` (ex-`timestamps`). |
| `_id: newId()` | Identifiant unique au même format qu'avant. |
| `...clean` | Spread : étale les champs validés dans l'objet. |
| `books.push(book)` | Ajoute le livre à la fin du tableau. |
| `await writeBooks(books)` | Réécrit tout le fichier avec la nouvelle version. |
| `res.status(201).json(book)` | 201 = Created (code correct après un POST). |
| `books.findIndex(item => item._id === id)` | Renvoie la position de l'élément, ou `-1` s'il n'existe pas. |
| `validateBook(req.body, { partial: true })` | Ex-`runValidators` : on valide seulement les champs envoyés. |
| `const updated = { ...books[index], ...clean, updatedAt: ... }` | L'ordre compte : `clean` écrase les anciennes valeurs, mais `_id` et `createdAt` sont préservés. Ex-`new: true` : on renvoie la version **après** modification. |
| `books[index] = updated` | Remplace l'élément à sa position (pas besoin de `findByIdAndUpdate`). |
| `books.splice(index, 1)` | Retire 1 élément à la position `index` (ex-`findByIdAndDelete`). |
| `res.status(200).json({ success: true, id })` | Confirmation simple que le frontend peut ignorer ou afficher. |

**À retenir :** les contrôleurs ne font **jamais** de `try/catch`. C'est `asyncHandler` qui s'en charge.

## `backend/src/middleware/asyncHandler.js`

| Code | Explication |
|---|---|
| `export const asyncHandler = (fn) => (req, res, next) => {...}` | Fonction d'ordre supérieur : elle reçoit un contrôleur et retourne un middleware Express. |
| `Promise.resolve(fn(req, res, next))` | Appelle le contrôleur et normalise le résultat en Promise (même s'il n'est pas async). |
| `.catch(next)` | En cas d'erreur, on la transmet à Express. C'est ce qui déclenche `errorHandler`. |
| Pourquoi ? | Express 4 ne capture **pas** les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier ferait planter le serveur. |

## `backend/src/middleware/errorMiddleware.js`

| Code | Explication |
|---|---|
| `export function notFound(req, res, next)` | Middleware classique à 3 paramètres. |
| `new Error(\`Route inconnue : ${req.method} ${req.originalUrl}\`)` | Template literal : on inclut la méthode et l'URL dans le message. |
| `error.status = 404` | On attache le code HTTP à l'erreur. |
| `next(error)` | Passer une erreur à `next()` dit à Express : « va au middleware d'erreur suivant ». |
| `export function errorHandler(err, req, res, next)` | **4 paramètres** : c'est ainsi qu'Express reconnaît un gestionnaire d'erreur. `next` est inutilisé mais obligatoire. |
| `console.error('❌ Erreur API :', err.message)` | Trace dans le terminal pour debogger. |
| `let status = err.status \|\| 500` | Statut attaché par `notFound`, sinon 500 par défaut. |
| `if (err.name === 'ValidationError')` | Cas de `models/Book.js` : champ invalide → 400. |
| `Object.values(err.errors).map((e) => e.message).join(' \| ')` | `err.errors` est un objet ; on prend ses valeurs, puis les messages, puis on les concatène. |
| Pourquoi plus de 409 ? | Il n'y a pas d'index unique dans le fichier JSON, donc pas de code `11000` à traduire. Les ids mal formés sont renvoyés directement en 400 par le contrôleur. |
| `res.status(status).json({ success: false, status, message })` | Format de réponse d'erreur **identique partout** : le frontend peut toujours lire `message`. |

## `backend/src/routes/bookRoutes.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Import. |
| `import { getBooks, getBookById, ... } from '../controllers/bookController.js'` | Import des 5 contrôleurs. |
| `import { asyncHandler } from '../middleware/asyncHandler.js'` | Import du wrapper. |
| `const router = express.Router()` | Crée un mini-routeur indépendant. |
| `router.route('/').get(...).post(...)` | Chaînage : même URL `/`, deux verbes différents. |
| `router.route('/:id').get(...).put(...).delete(...)` | Même logique pour une ressource précise. |
| `:id` | Paramètre dynamique : il sera disponible dans `req.params.id`. |
| `export default router` | `app.js` le monte sur `/api/books`. |

Tableau final des routes :

| Méthode | URL | Contrôleur | Succès |
|---|---|---|---|
| GET | `/api/books` | `getBooks` | 200 + tableau |
| GET | `/api/books/:id` | `getBookById` | 200 + livre |
| POST | `/api/books` | `createBook` | 201 + livre créé |
| PUT | `/api/books/:id` | `updateBook` | 200 + livre modifié |
| DELETE | `/api/books/:id` | `deleteBook` | 200 + `{ success, id }` |

## `backend/src/utils/seed.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Génère les identifiants des livres de démo. |
| `import { readBooks, writeBooks } from '../config/db.js'` | Lit et écrit le fichier. |
| `const DEMO_BOOKS = [...]` | Tableau de 6 objets respectant le contrat (genre compris dans `GENRES`). |
| `try { books = await readBooks() } catch { books = [] }` | Si le fichier n'existe pas encore (appel direct de `npm run seed`), on part de zéro. |
| `if (books.length > 0) return` | **Garde-fou** : on ne remplace jamais des données existantes. |
| `DEMO_BOOKS.map((book, index) => ({ _id: ..., ...book, createdAt, updatedAt }))` | Construit les 6 livres complets avec un id et des horodatages. |
| `new Date(now - index * 1000).toISOString()` | Décalage d'une seconde : le tri « plus récents » garde l'ordre de la liste. |
| `await writeBooks(seeded)` | Écrit les 6 livres en une seule fois. |
| `console.log(...)` | Confirmation du remplissage. |

---

# PARTIE FRONTEND

## `frontend/package.json`

| Code | Explication |
|---|---|
| `"dev": "vite"` | Lance le serveur de développement avec Fast Refresh. |
| `"build": "vite build"` | Génère le dossier `dist/` optimisé pour la production. |
| `"react": "^18.3.1"` | Bibliothèque UI. |
| `"react-dom": "^18.3.1"` | Pont entre React et le DOM du navigateur. |
| `"react-router-dom": "^6.30.1"` | Routage côté client (URLs sans rechargement). |
| `"vite": "^6.3.5"` | Bundler moderne : il sert les fichiers et compile le JSX. |
| `"@vitejs/plugin-react": "^4.7.0"` | Plugin qui activé JSX + HMR dans Vite. |

## `frontend/index.html`

| Code | Explication |
|---|---|
| `<html lang="fr">` | Langue déclarée pour l'accessibilité et les moteurs de recherche. |
| `<meta charset="UTF-8" />` | Encodage des caractères (accents compris). |
| `<meta name="viewport" ...>` | Indispensable pour que la mise en page soit correcte sur mobile. |
| `<div id="root"></div>` | **Point de montage** : React va injecter toute l'application ici. |
| `<script type="module" src="/src/main.jsx">` | `type="module"` autorise les `import` et charge Vite. |

## `frontend/vite.config.js`

| Code | Explication |
|---|---|
| `import { defineConfig } from 'vite'` | Helper qui fournit l'auto-complétion et la validation de la config. |
| `import react from '@vitejs/plugin-react'` | Import du plugin React. |
| `plugins: [react()]` | Active la transformation JSX et le rechargement à chaud. |
| `server.port = 5173` | Port par défaut ; il doit correspondre à `CORS_ORIGIN` du backend. |
| `server.open = false` | Évite d'ouvrir automatiquement un navigateur (pratique en terminal). |

## `frontend/src/main.jsx`

| Code | Explication |
|---|---|
| `import React from 'react'` | Nécessaire pour `<React.StrictMode>`. |
| `import ReactDOM from 'react-dom/client'` | API React 18 (remplace l'ancien `react-dom`). |
| `import { BrowserRouter } from 'react-router-dom'` | Fournit le contexte de routage à toute l'application. |
| `import App from './App.jsx'` | Composant racine. |
| `import { BookProvider } from './context/BookContext.jsx'` | Fournit le state global. |
| `import './styles.css'` | Import du CSS : Vite l'injecte dans la page. |
| `ReactDOM.createRoot(document.getElementById('root'))` | Sélectionne le `<div id="root">` et crée une racine React. |
| `.render(<React.StrictMode>...</React.StrictMode>)` | StrictMode active des contrôles en dev (effets appelés deux fois, détection d'effets de bord). |
| `<BrowserRouter>` | Doit entourer tous les composants qui utilisent `Link`, `useParams`, etc. |
| `<BookProvider>` | Doit entourer tous les composants qui utilisent `useBooks()`. |

**Ordre des fournisseurs** : `BrowserRouter` → `BookProvider` → `App`. L'ordre n'est pas crucial ici, mais il faut que les deux soient **au-dessus** de `App`.

## `frontend/src/App.jsx`

| Code | Explication |
|---|---|
| `import { Routes, Route } from 'react-router-dom'` | `Routes` = conteneur, `Route` = une correspondance URL→composant. |
| `import Navbar ...` | Composant de layout. |
| `import Home / BookDetail / BookFormPage / NotFound ...` | Les 4 pages. |
| `<div className="app-shell">` | Conteneur flex pour coller le footer en bas. |
| `<main className="container">` | Contenu principal,largeur limitée. |
| `<Route path="/" element={<Home />} />` | Page d'accueil. |
| `<Route path="/books/:id" element={<BookDetail />} />` | `:id` est lu par `useParams()` dans la page. |
| `<Route path="/add" element={<BookFormPage mode="create" />} />` | On passe une **prop** pour choisir le mode du formulaire. |
| `<Route path="/edit/:id" element={<BookFormPage mode="edit" />} />` | Même composant, autre mode + un id. |
| `<Route path="*" element={<NotFound />} />` | `*` = joker : toute URL non reconnue. |
| `<footer className="footer">` | Pied de page commun. |

## `frontend/src/api/books.js`

| Code | Explication |
|---|---|
| `import.meta.env.VITE_API_URL` | Variables d'environnement exposées par Vite au navigateur (préfixe `VITE_` obligatoire). |
| `\|\| 'http://localhost:5001/api/books'` | Repli si aucune variable n'est définie. |
| `async function request(path = '', options = {})` | Paramètres par défaut : on peut appeler `request()` sans rien. |
| `await fetch(\`\${BASE_URL}\${path}\`, {...})` | Concaténation de l'URL de base et du chemin. |
| `...options` | Spread : on récupère `method`, `body` etc. |
| `'Content-Type': 'application/json'` | Indique au serveur que le corps est du JSON. |
| `...(options.headers \|\| {})` | Spread des en-têtes éventuels, avec `\|\| {}` pour éviter `undefined`. |
| **`...options` AVANT `headers`** | Ordre important : sinon un `headers` de `options` écraserait notre Content-Type. |
| `response.status === 204 ? null : await response.json()` | Pas de corps à parser sur un 204 No Content. |
| `if (!response.ok)` | `ok` vaut `false` pour tout statut ≥ 400. |
| `throw new Error(data?.message \|\| ...)` | `?.` = optional chaining : évite une erreur si `data` est `null`. |
| `return data` | Le JSON est renvoyé à l'appelant. |
| `new URLSearchParams(Object.entries(params).filter(([, value]) => value))` | Transforme `{search:'dune', genre:''}` en `search=dune` en ignorant les valeurs vides. |
| `.toString()` | Donne la chaîne finale `search=dune&sort=title`. |
| `export function fetchBooks / fetchBook / createBook / updateBook / deleteBook` | Une fonction par endpoint. Toutes retournent une Promise. |
| `JSON.stringify(book)` | Convertit l'objet JS en chaîne JSON pour le corps de la requête. |

## `frontend/src/context/BookContext.jsx`

| Code | Explication |
|---|---|
| `createContext(null)` | Crée le contexte. `null` permet de détecter un composant utilisé hors du provider. |
| `export function BookProvider({ children })` | `children` = tous les composants enveloppés. |
| `useState([])` / `useState(true)` / `useState('')` | Trois états locaux : données, chargement, erreur. |
| `useCallback(async (params = {}) => {...}, [])` | Mémoïse la fonction : `loadBooks` garde la même référence entre les rendus. Sans ça, le `useEffect` de Home se relancerait en boucle. |
| `setLoading(true); setError('')` | On remet l'état à zéro avant chaque chargement. |
| `setBooks(await api.fetchBooks(params))` | On attend la réponse puis on remplace le tableau. |
| `catch (err) { setError(err.message) }` | On affiche le message d'erreur du backend. |
| `finally { setLoading(false) }` | Exécuté dans tous les cas : essential pour ne pas rester sur « Chargement… ». |
| `setBooks((prev) => [created, ...prev])` | Forme fonctionnelle de `setState` : on part de l'état **précédent**, donc pas de perte de données. |
| `prev.map((book) => (book._id === id ? updated : book))` | Remplace uniquement le livre concerné ; les autres gardent la même référence. |
| `prev.filter((book) => book._id !== id)` | Retire le livre supprimé. |
| **`Immuabilité`** | On ne fait jamais `books.push()` : React détecte les changements par référence. |
| `useMemo(() => ({...}), [books, loading, error, loadBooks])` | Évite de recréer l'objet `value` à chaque rendu. |
| `<BookContext.Provider value={value}>` | Rend `value` accessible à tous les descendants. |
| `useContext(BookContext)` | Hook de lecture du contexte. |
| `if (!ctx) throw new Error(...)` | Erreur explicite si on oublie le provider : beaucoup plus simple à déboguer qu'un `undefined`. |

## `frontend/src/components/Navbar.jsx`

| Code | Explication |
|---|---|
| `import { Link, NavLink }` | `Link` = navigation sans rechargement ; `NavLink` = `Link` + état actif. |
| `<Link to="/" className="brand">` | Retour au catalogue. |
| `className={({ isActive }) => (isActive ? 'active' : '')}` | `NavLink` passe un objet avec `isActive` : on choisit la classe CSS en conséquence. |
| `end` sur le `NavLink` de `/` | Sans `end`, le lien serait actif sur **toutes** les URLs commençant par `/`. |

## `frontend/src/components/SearchBar.jsx`

| Code | Explication |
|---|---|
| `const GENRES = ['', 'Fiction', ...]` | Chaîne vide = « tous les genres » (envoyée au backend, elle est ignorée par `if (genre)`). |
| `{ search, genre, sort, onChange }` | Props : valeurs contrôlées + callback de remontée. |
| `const { name, value } = event.target` | Le `name` de l'input sert de clé dans l'objet `filters`. |
| `onChange(name, value)` | Le parent met à jour son état ; le composant reste « contrôlé ». |
| `value={search}` | La valeur affichée vient **uniquement** des props (source de vérité unique). |
| `GENRES.map((item) => <option key={item} ...>)` | `key` obligatoire pour les listes React. |

## `frontend/src/components/BookCard.jsx`

| Code | Explication |
|---|---|
| `{ book, onDelete }` | Reçoit un livre et éventuellement une fonction de suppression. |
| `book.imageUrl ? <img> : <span>` | Rendu conditionnel avec l'opérateur ternaire. |
| `book.title.charAt(0).toUpperCase()` | Première lettre en majuscule comme substitut de couverture. |
| `{Number(book.price).toFixed(2)} €` | Conversion en nombre puis formatage à 2 décimales. |
| `<Link to={\`/books/\${book._id}\`}>` | URL dynamique construite avec un template literal. |
| `onClick={() => onDelete(book._id)}` | Flèche pour **ne pas appeler** la fonction immédiatement : on crée un callback. |
| `{onDelete && <button ...>}` | Le bouton n'apparaît que si la fonction est fournie. |

## `frontend/src/components/BookForm.jsx`

| Code | Explication |
|---|---|
| `const GENRES = [...]` | Même liste que `models/Book.js` côté backend (duplication volontaire ici, à mutualiser plus tard). |
| `const EMPTY_FORM = {...}` | Valeurs initiales : tout vide sauf le genre par défaut. |
| `useState(() => ({ ...EMPTY_FORM, ...(initialValues \|\| {}) }))` | Initialiseur paresseux. Le spread de `initialValues` écrase les valeurs vides en mode édition. |
| `const [errors, setErrors] = useState({})` | Objet `{ champ: message }`. |
| `const [busy, setBusy] = useState(false)` | Empêche les doubles soumissions. |
| `const { name, value } = event.target` | Gestion générique : un seul `handleChange` pour 7 champs. |
| `setForm((prev) => ({ ...prev, [name]: value }))` | `[name]` = **clé calculée** : la propriété porte le nom du champ. |
| `function validate()` | Renvoie un objet d'erreurs. Objet vide = tout est valide. |
| `if (!form.title.trim()) next.title = ...` | `trim()` évite qu'un titre composé d'espaces passe la validation. |
| `Number(form.price)` + `Number.isNaN(...)` | Les inputs `type="number"` renvoient encore des **chaînes** : on convertit puis on vérifie. |
| `event.preventDefault()` | Empêche le navigateur de recharger la page (comportement par défaut d'un formulaire). |
| `if (Object.keys(found).length > 0) return` | Arrêt immédiat si des erreurs existent. |
| `await onSubmit({ ...form, price: Number(...), publishedYear: Number(...) })` | On envoie des **nombres** au backend, pas des chaînes. |
| `catch (err) { setErrors({ submit: err.message }) }` | Erreur API (ex. validation du backend) affichée en bas du formulaire. |
| `function Field({...})` déclaré **hors** de `BookForm` | Factorise le markup d'un champ. S'il était déclaré à l'intérieur, React le recréerait à chaque frappe → l'input serait démonté et perdrait le focus. |
| `value={form.title} error={errors.title} onChange={handleChange}` | Le champ reste **contrôlé** par le parent : valeur et erreur lui sont passées en props. |
| `{children \|\| <input ... />}` | Si on fournit un enfant (`select`, `textarea`), on l'utilise ; sinon un `input` standard. |
| `{error && <small ...>}` | Rendu conditionnel court-circuit : le message n'apparaît que s'il existe. |
| `noValidate` | Désactive la validation HTML native pour utiliser la nôtre (messages cohérents avec le backend). |
| `disabled={busy}` | Bouton désactivé pendant la requête. |
| `{busy ? 'Enregistrement…' : submitLabel}` | Retour visuel immédiat. |

## `frontend/src/pages/Home.jsx`

| Code | Explication |
|---|---|
| `const { books, loading, error, loadBooks, removeBook } = useBooks()` | On consomme tout ce dont la page a besoin via le contexte. |
| `useState({ search: '', genre: '', sort: 'newest' })` | Un seul objet d'état pour les 3 filtres. |
| `useEffect(() => {...}, [filters, loadBooks])` | Se relance à chaque changement de `filters` ou de `loadBooks`. |
| `setTimeout(() => loadBooks(filters), 250)` | **Debounce** : on attend la fin de la frappe avant d'appeler l'API. |
| `return () => clearTimeout(timer)` | Nettoyage : annule le timer précédent et évite les appels en doublon. |
| `setFilters((prev) => ({ ...prev, [name]: value }))` | Met à jour un seul champ sans écraser les autres. |
| `window.confirm(...)` | Dialogue natif Oui/Annulé. |
| `if (!window.confirm(...)) return` | Sort si l'utilisateur annule. |
| `<SearchBar {...filters} onChange={handleFilterChange} />` | Spread des props : équivalent à `search={...} genre={...} sort={...}`. |
| `loading ? ... : books.length === 0 ? ... : ...` | Trois états d'affichage : chargement / vide / grille. |
| `books.map((book) => <BookCard key={book._id} ...>)` | Transformation du tableau en JSX. |
| `${books.length > 1 ? 's' : ''}` | Pluriel simple (une concaténation conditionnelle). |

## `frontend/src/pages/BookDetail.jsx`

| Code | Explication |
|---|---|
| `const { id } = useParams()` | Lit `:id` dans l'URL. |
| `const [book, setBook] = useState(null)` | `null` = pas encore chargé (différent de « introuvable »). |
| `let cancelled = false` | Drapeau local à l'effet. |
| `fetchBook(id).then(...).catch(...).finally(...)` | Chaîne de Promises : succès / erreur / toujours. |
| `if (!cancelled) setBook(data)` | Évite de mettre à jour l'état si l'utilisateur a déjà quitté la page. |
| `return () => { cancelled = true }` | Fonction de nettoyage de l'effet. |
| `}, [id])` | Recharge si l'id change (navigation d'un livre à l'autre). |
| `if (loading) return <p>...</p>` | **Retours anticipés** : on sort avant le reste du composant. |
| `Number(book.price).toFixed(2)` | Formatage du prix. |
| `<Link to={\`/edit/\${book._id}\`}>` | Lien vers le formulaire pré-rempli. |

## `frontend/src/pages/BookFormPage.jsx`

| Code | Explication |
|---|---|
| `export default function BookFormPage({ mode })` | `mode` vient de la prop passée dans `App.jsx` (`'create'` ou `'edit'`). |
| `const { id } = useParams()` | `undefined` en création, un identifiant de 24 caractères en édition. |
| `const navigate = useNavigate()` | Hook de redirection programmatique. |
| `const [loading, setLoading] = useState(mode === 'edit')` | En création, rien à charger donc `false` directement. |
| `if (mode !== 'edit') return` | Sortie anticipée dans l'effet : pas d'appel API inutile. |
| `.then(setInitialValues)` | On stocke le livre reçu pour pré-remplir le formulaire. |
| `if (mode === 'create') await addBook(values); else await editBook(id, values)` | Une seule page, deux comportements. |
| `navigate('/')` | Retour au catalogue après succès. Si l'API échoue, `BookForm` attrape l'erreur et `navigate` n'est jamais atteint. |
| `key={id \|\| 'new'}` | Force un nouveau montage du formulaire si on change de livre sans quitter la page. |

## `frontend/src/pages/NotFound.jsx`

| Code | Explication |
|---|---|
| `<h1>404</h1>` | Code HTTP affiché. |
| `<Link to="/" className="btn">` | Donne toujours un chemin de sortie à l'utilisateur. |

## `frontend/src/styles.css` (par blocs)

| Bloc | Explication |
|---|---|
| `:root { --bg: ...; --accent: ... }` | Variables CSS : changer une couleur ici la change partout. |
| `font-family: system-ui, ...` | Police système : rapide et adaptée à l'OS. |
| `* { box-sizing: border-box }` | Le `padding` compte dans la largeur : les grilles débordent moins. |
| `.container { width: min(1120px, 92%); margin-inline: auto; }` | Largeur max 1120px, 92% sur petit écran, centré automatiquement. |
| `.app-shell { display: flex; flex-direction: column; min-height: 100vh }` | Permet au footer de rester en bas même si la page est courte. |
| `main.container { flex: 1 }` | Le main occupe toute la hauteur disponible. |
| `.navbar { position: sticky; top: 0 }` | Barre fixée en haut lors du scroll. |
| `.btn:hover { transform: translateY(-1px) }` | Micro-animation au survol. |
| `.btn:disabled { cursor: not-allowed }` | Signal visuel pendant l'enregistrement. |
| `.search-bar { grid-template-columns: 1fr 180px 180px }` | Recherche large + deux menus étroits. |
| `.book-grid { grid-template-columns: repeat(auto-fill, minmax(235px, 1fr)) }` | Grille responsive : autant de colonnes que possible, chaque carte ≥ 235px. |
| `.price { margin-top: auto }` | Pousse le prix en bas de la carte (flex column). |
| `.field { display: grid; gap: .35rem }` | Label au-dessus du champ, espacement régulier. |
| `.detail-grid { grid-template-columns: 300px 1fr }` | Couverture à gauche, texte à droite. |
| `@media (max-width: 760px) { ... }` | Sur mobile : une seule colonne partout. |

---

## Checklist « je sais réécrire le projet »

Coche chaque item sans regarder le code :

- [ ] Je sais pourquoi `dotenv.config()` doit être appelé avant `app.listen()`.
- [ ] Je sais expliquer la différence entre `400`, `404`, `409` et `500`.
- [ ] Je sais filtrer un tableau avec `filter()` et le trier avec `sort()`.
- [ ] Je sais expliquer pourquoi l'ordre des spreads compte dans `{ ...ancien, ...clean }`.
- [ ] Je sais pourquoi `asyncHandler` existe (Express 4).
- [ ] Je sais expliquer le chemin d'une requête du navigateur jusqu'au fichier `books.json`.
- [ ] Je sais différencier `useState`, `useEffect`, `useCallback`, `useMemo` et `useContext`.
- [ ] Je sais expliquer le debounce et la fonction de nettoyage de `useEffect`.
- [ ] Je sais pourquoi on ne modifie jamais un état avec `push()`.
- [ ] Je sais expliquer le optional chaining `data?.message`.
- [ ] Je sais pourquoi `{...options}` est placé avant `headers` dans `fetch`.
- [ ] Je sais expliquer `key` dans une liste React et `key={id || 'new'}`.

Si un item coince → relis la ligne correspondante dans le tableau, puis recopie le fichier **de mémoire** dans un dossier `reconstruction/`.

