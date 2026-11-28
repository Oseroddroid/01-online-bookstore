// Client HTTP : TOUTE communication avec le backend passe par ce fichier.
// Ainsi, si l'API change, on ne modifie qu'un seul endroit.

// import.meta.env lit les variables VITE_* définies dans .env.local
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/books';

// Fonction centrale : elle évite de répéter fetch / gestion d'erreur partout.
async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options, // méthode, body...
    headers: {
      'Content-Type': 'application/json', // on envoie du JSON
      ...(options.headers || {}),
    },
  });

  // Les réponses 204 n'ont pas de corps : on ne tente pas de les parser.
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    // Le backend renvoie { success, status, message } -> on remonte le message.
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}

// GET /api/books?search=...&genre=...&sort=...
export function fetchBooks(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value) // on retire les valeurs vides
  ).toString();

  return request(query ? `?${query}` : '');
}

// GET /api/books/:id
export function fetchBook(id) {
  return request(`/${id}`);
}

// POST /api/books
export function createBook(book) {
  return request('', { method: 'POST', body: JSON.stringify(book) });
}

// PUT /api/books/:id
export function updateBook(id, book) {
  return request(`/${id}`, { method: 'PUT', body: JSON.stringify(book) });
}

// DELETE /api/books/:id
export function deleteBook(id) {
  return request(`/${id}`, { method: 'DELETE' });
}
