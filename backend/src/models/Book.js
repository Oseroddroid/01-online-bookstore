// "Modèle" de données : la forme d'un livre et les règles de validation.
// Avant c'était un schéma Mongoose ; maintenant c'est une simple fonction JavaScript.
// Le contrôleur l'appelle avant toute création ou modification.

// Liste fermée de genres : évite n'importe quelle valeur dans la base.
export const GENRES = ['Fiction', 'Non-fiction', 'Science', 'Histoire', 'Fantastique', 'Autre'];

const CURRENT_YEAR = new Date().getFullYear();

// Fabrique une erreur avec le même format que celle qu'attend errorMiddleware.js.
// err.errors est un objet du type { title: { message: '...' }, ... }.
function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError'; // errorMiddleware reconnaît ce nom
  error.status = 400;
  error.errors = errors;
  return error;
}

export function validateBook(input, { partial = false } = {}) {
  // partial = true pour un PUT : on ne vérifie que les champs réellement envoyés.
  const source = input && typeof input === 'object' ? input : {};
  const errors = {}; // on collecte TOUTES les erreurs avant de les renvoyer
  const clean = {}; // objet nettoyé (trim) et ne contenant que les champs autorisés

  const has = (name) => Object.hasOwn(source, name);

  // --- Titre : chaîne obligatoire, 120 caractères maximum ---
  if (!has('title')) {
    if (!partial) errors.title = { message: 'Le titre est obligatoire' };
  } else if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.title = { message: 'Le titre est obligatoire' };
  } else if (source.title.trim().length > 120) {
    errors.title = { message: 'Le titre ne peut pas dépasser 120 caractères' };
  } else {
    clean.title = source.title.trim();
  }

  // --- Auteur : chaîne obligatoire ---
  if (!has('author')) {
    if (!partial) errors.author = { message: "L'auteur est obligatoire" };
  } else if (typeof source.author !== 'string' || !source.author.trim()) {
    errors.author = { message: "L'auteur est obligatoire" };
  } else {
    clean.author = source.author.trim();
  }

  // --- Description : chaîne obligatoire ---
  if (!has('description')) {
    if (!partial) errors.description = { message: 'La description est obligatoire' };
  } else if (typeof source.description !== 'string' || !source.description.trim()) {
    errors.description = { message: 'La description est obligatoire' };
  } else {
    clean.description = source.description.trim();
  }

  // --- Genre : 'Autre' par défaut, sinon doit être dans la liste fermée ---
  if (!has('genre')) {
    if (!partial) clean.genre = 'Autre';
  } else if (!GENRES.includes(source.genre)) {
    errors.genre = { message: `Genre invalide : '${source.genre}'` };
  } else {
    clean.genre = source.genre;
  }

  // --- Prix : nombre obligatoire, positif ou nul ---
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

  // --- Année de publication : optionnelle, bornée entre 1450 et cette année ---
  if (has('publishedYear')) {
    const year = Number(source.publishedYear);
    if (source.publishedYear === '' || source.publishedYear === null || !Number.isInteger(year)) {
      errors.publishedYear = { message: "L'année doit être un nombre entier" };
    } else if (year < 1450) {
      errors.publishedYear = { message: 'Année trop ancienne' };
    } else if (year > CURRENT_YEAR) {
      errors.publishedYear = { message: "L'année ne peut pas être dans le futur" };
    } else {
      clean.publishedYear = year;
    }
  }

  // --- Image : optionnelle, chaîne vide si absente ---
  if (!has('imageUrl')) {
    if (!partial) clean.imageUrl = '';
  } else if (typeof source.imageUrl !== 'string') {
    errors.imageUrl = { message: "L'URL de l'image doit être une chaîne" };
  } else {
    clean.imageUrl = source.imageUrl.trim();
  }

  // S'il y a au moins une erreur, on jette : asyncHandler la transmet à errorMiddleware.
  if (Object.keys(errors).length > 0) throw makeValidationError(errors);

  return clean;
}
