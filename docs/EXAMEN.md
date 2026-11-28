# Examen — Projet 01 : Librairie React + Express + JSON

**Règle :** ferme tous les fichiers de code. Tu as le droit de regarder `FICHES.md` **uniquement** pour la question 1. Corrigé dans `CORRIGE.md`, à n'ouvrir qu'à la fin.

Durée cible : 30–40 min. Barème : **/40**.

---

## Partie A — Compréhension (10 pts)

Réponds en une ou deux phrases maximum.

1. Pourquoi `dotenv.config()` est-il appelé avant `app.listen()` ? **(1)**
2. Quelle est la différence entre un code `400` et un code `404` ? Donne un exemple de chaque dans ce projet. **(1)**
3. Pourquoi les middlewares `notFound` et `errorHandler` doivent-ils être placés **en fin** de `app.js` ? **(1)**
4. À quoi sert `asyncHandler` et quel problème résout-il avec Express 4 ? **(1)**
5. Dans `{ ...books[index], ...clean, updatedAt }`, pourquoi l'ordre des spreads est-il important ? **(1)**
6. À quoi sert l'option `{ partial: true }` passée à `validateBook` dans un PUT ? **(1)**
7. Comment la recherche sur le titre et l'auteur fonctionne-t-elle ici, sans expression régulière ? **(1)**
8. Pourquoi tester `source.price === ''` avant `Number(source.price)` ? **(1)**
9. Quelle est la différence entre `--watch` de Node et le HMR de Vite ? **(1)**
10. Pourquoi les identifiants sont-ils des chaînes de 24 caractères hexadécimaux ? **(1)**

---

## Partie B — Prédiction de comportement (8 pts)

Pour chaque situation, dis ce qui se passe et pourquoi.

11. Tu envoies `POST /api/books` avec `{ "title": "", "author": "X", "description": "Y", "price": -2 }`. Quel statut et quel message ? **(2)**
12. Tu envoies `GET /api/books/123`. Quel statut ? Pourquoi pas un 404 ? **(2)**
13. Tu supprimes `app.use(cors(...))`. Que se passe-t-il dans le navigateur ? **(2)**
14. Tu oublies `{...options}` dans le `fetch` de `api/books.js` et tu gardes uniquement `headers`. Quelle requête sera envoyée ? **(2)**

---

## Partie C — Écriture de mémoire (14 pts)

**Interdiction de copier.** Écris le code requis.

15. Écris la fonction `validateBook(input, { partial = false })` complète avec un objet `errors` et un objet `clean`. Règles : **(5)**
    - `title` requis + trim + max 120
    - `author` et `description` requis + trim
    - `genre` dans `GENRES`, défaut `Autre`
    - `price` requis, converti en nombre, ≥ 0
    - `publishedYear` entier entre 1450 et l'année courante
    - `imageUrl` défaut `''`
    - jeter une erreur `ValidationError` avec `err.errors` si besoin

16. Écris le contrôleur `getBooks` complet : lecture de `req.query`, `filter()` sur titre/auteur en minuscules, filtre genre, tri via un dictionnaire de fonctions de comparaison, `res.status(200).json(...)`. **(5)**

17. Écris le `useEffect` de `Home.jsx` avec debounce de 250 ms **et** sa fonction de nettoyage. **(2)**

18. Écris la fonction `request()` de `api/books.js` (fetch + headers + gestion du `!response.ok`). **(2)**

---

## Partie D — Débogage (5 pts)

19. Le frontend affiche toujours « Chargement… » alors que l'API répond. Donne **deux causes possibles** et leur correction. **(2)**
20. Après un POST, tous les autres livres ont disparu de `books.json`. Quelle ligne est probablement fausse ? **(1)**
21. Le tri `priceAsc` classe `100` avant `20`. Quelle est la cause et comment la corriger ? **(1)**
22. La liste ne se rafraîchit pas après création. Quelle ligne du contexte manque ? **(1)**

---

## Partie E — Explication orale (3 pts)

23. À l'oral, en 60 secondes, explique **le trajet complet** d'une requête `GET /api/books?search=dune` depuis le clic utilisateur jusqu'à l'affichage des cartes. Cite au moins 6 fichiers. **(3)**

---

## Comment auto-évaluer sans tricher

- Note ta réponse avant d'ouvrir `CORRIGE.md`.
- Pour les questions de code : compare **l'intention**, pas les mots exacts. Une variable nommée différemment mais qui fait la même chose = réussi.
- Si tu as < 30/40 : relis uniquement les lignes du `GUIDE.md` correspondant aux questions ratées, puis refais l'examen le lendemain.
- Si tu as ≥ 35/40 : tu peux passer au projet 02.
