# Script d'explication orale — Projet 01 (5 à 7 minutes)

À réciter **sans regarder le code**. Les phrases en italique sont les transitions.

---

## 1. Présentation générale (30 s)

> « Ce projet est une librairie en ligne full-stack. Le frontend React tourne sur le port 5173, le backend Express sur le port 5001, et les données sont dans un simple fichier JSON, `backend/data/books.json`. Le backend expose cinq routes REST pour le CRUD des livres. Le frontend consomme ces routes via un client fetch centralisé et stocke les livres dans un Context React. »

*« Je vais d'abord présenter le backend, de bas en haut, puis le frontend. »*

## 2. Le contrat de données — `models/Book.js` (45 s)

> « Je commence par la validation, parce que c'est le contrat du projet. La fonction `validateBook` reçoit les données et renvoie un objet `clean` qui ne contient que les champs autorisés. Un livre a un titre et un auteur requis, une description requise, un genre choisi dans une liste fermée, un prix converti en nombre et positif, une année entière entre 1450 et l'année courante, et une URL d'image optionnelle. Je fais un `trim` sur les champs texte pour éviter les espaces parasites.
> Le paramètre `partial: true` permet de n'envoyer qu'un seul champ lors d'une mise à jour. Si une règle est violée, je jette une erreur `ValidationError` avec un objet `errors`, exactement au format attendu par le middleware d'erreur.
> Les horodatages `createdAt` et `updatedAt` ne sont pas calculés ici : c'est le contrôleur qui les ajoute au moment de l'écriture. »

*« Une fois le contrat défini, je peux écrire la logique qui lit et écrit le fichier. »*

## 3. Les contrôleurs — `controllers/bookController.js` (1 min 15)

> « J'ai cinq contrôleurs. `getBooks` lit `req.query`, charge le fichier avec `readBooks`, puis filtre le tableau avec `filter()` : la recherche passe en minuscules avec `toLocaleLowerCase` et utilise `includes()` sur le titre **ou** l'auteur. Je filtre aussi par genre, puis je traduis le paramètre de tri grâce à un dictionnaire de fonctions de comparaison, avec un repli sécurisé sur « newest ».
>
> Pour un id, je vérifie d'abord le format avec une regex de 24 caractères hexadécimaux, sinon je réponds 400. Je cherche ensuite avec `find` sur `_id`. Si le livre n'existe pas, je réponds 404.
>
> La création appelle `validateBook`, ajoute `_id` généré avec `randomBytes(12)`, les deux horodatages, pousse le livre dans le tableau puis réécrit le fichier, et renvoie 201. La mise à jour utilise `findIndex`, valide avec `partial: true`, puis reconstruit l'objet avec `{ ...ancien, ...clean, updatedAt }` — l'ordre des spreads est essentiel, sinon on renvoie l'ancienne version. La suppression utilise `splice`. »

*« Mais ces fonctions sont asynchrones : qui attrape leurs erreurs ? »*

## 4. Le wrapper et les erreurs — `middleware/` (45 s)

> « `asyncHandler` enveloppe le contrôleur, appelle sa Promise et transmet le rejet à `next`. C'est nécessaire avec Express 4, qui ne capture pas les erreurs des fonctions async automatiquement.
>
> Dans `errorMiddleware`, j'ai deux middlewares. `notFound` fabrique une erreur 404 avec la méthode et l'URL, puis appelle `next`. `errorHandler`, lui, a quatre paramètres — c'est comme ça qu'Express le reconnaît. Quand l'erreur porte le nom `ValidationError`, il concatène tous les messages de `err.errors` et renvoie 400. Sinon il garde le statut attaché à l'erreur, ou 500 par défaut. Il renvoie toujours le même format JSON avec un champ `message`, ce qui simplifie le frontend. »

*« Il reste à assembler tout ça et à démarrer. »*

## 5. Assemblage et démarrage — `app.js`, `server.js`, `config/db.js` (45 s)

> « `app.js` configure Express dans un ordre précis : CORS d'abord pour autoriser le port 5173, puis `express.json` pour remplir `req.body`, puis une route de santé, puis le montage du routeur sur `/api/books`, et enfin les deux middlewares d'erreur **à la toute fin**. Si `notFound` était avant les routes, tout serait 404.
>
> `routes/bookRoutes.js` ne contient aucune logique : juste cinq associations verbe + chemin + contrôleur.
>
> `config/db.js` reconstruit le chemin absolu vers `data/books.json` avec `import.meta.url` et `path.resolve`. `connectDB` crée le dossier avec `fs.mkdir({ recursive: true })`, crée le fichier s'il n'existe pas, puis appelle `seedBooks` via un import dynamique pour éviter un cycle d'imports. `readBooks` fait `JSON.parse`, `writeBooks` fait `JSON.stringify` avec une indentation de 2.
>
> `server.js` appelle `dotenv.config` en premier, attend `connectDB` avec `await`, puis `app.listen`. »

*« Passons maintenant au client. »*

## 6. Le client HTTP et l'état — `api/books.js`, `BookContext.jsx` (1 min 15)

> « Toutes les requêtes passent par `api/books.js`. La fonction `request` centralise fetch, les headers JSON, la lecture de la réponse et la gestion de `response.ok`. La garde sur le statut 204 évite de parser un corps vide. Le spread de `options` est placé **avant** `headers` pour que notre Content-Type ne soit pas écrasé. Les autres fonctions ne sont que des wrappers autour de cette fonction.
>
> Le contexte React détient trois états : books, loading et error. `loadBooks` est mémoïsé avec useCallback — c'est important, sinon sa référence changerait à chaque rendu et le useEffect de Home tournerait en boucle. Les actions add, edit et remove utilisent des mises à jour immuables avec les formes fonctionnelles de setState : je remplace le tableau avec spread, map ou filter, jamais avec push. Le tout est exposé via useMemo et consommé par le hook useBooks. »

*« Comment les pages utilisent-elles tout ça ? »*

## 7. Les pages — `Home.jsx` et le formulaire (1 min)

> « Home garde les filtres dans un objet search, genre, sort. Un useEffect avec un debounce de 250 ms appelle loadBooks après la dernière frappe, et la fonction de retour annule le timer précédent. J'affiche trois états : chargement, liste vide, ou grille de BookCard.
>
> Le formulaire est partagé entre l'ajout et l'édition grâce à une prop `mode`. Les champs sont contrôlés : leur valeur vient de l'état et handleChange la met à jour avec une clé calculée. La validation côté client évite un aller-retour réseau. Le composant Field est défini en dehors de BookForm pour ne pas perdre le focus à chaque frappe. Enfin, onSubmit convertit explicitement le prix et l'année en nombres, parce que les inputs type number renvoient des chaînes — et le backend refait la conversion de son côté par sécurité. »

*« Pour finir, le routage et le style. »*

## 8. Routage, style, vérification (30 s)

> « `main.jsx` monte l'application dans le div root, avec BrowserRouter puis BookProvider autour de App. `App.jsx` déclare cinq routes, dont une route joker pour la page 404. Le CSS utilise des variables dans `:root` et une grille responsive avec `minmax`.
>
> Le projet est vérifié par un examen en cinq parties qui teste la compréhension, la prédiction de comportement, l'écriture de mémoire, le débogage et cette explication orale. »

---

## Questions que l'examinateur peut poser et réponses courtes

| Question | Réponse en une phrase |
|---|---|
| Pourquoi CORS ? | Le navigateur bloque sinon les appels du port 5173 vers le port 5001. |
| Pourquoi un fichier JSON ? | Aucun serveur de base à installer, et les données survivent au redémarrage. |
| Différence 400 / 404 ? | 400 = entrée invalide ; 404 = ressource absente. |
| Pourquoi useCallback ? | Pour garder une référence stable et éviter les effets en boucle. |
| Pourquoi le debounce ? | Pour ne pas envoyer une requête à chaque caractère. |
| Pourquoi l'ordre des spreads en PUT ? | `...clean` doit écraser l'ancien objet, pas l'inverse. |
| Pourquoi Field hors de BookForm ? | Sinon l'input est remonté à chaque frappe et perd le focus. |
| Où sont les données ? | Dans `backend/data/books.json`, créé avec 6 livres au premier lancement. |
