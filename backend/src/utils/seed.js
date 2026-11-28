// Données de démonstration.
// seedBooks() est appelée au démarrage (voir config/db.js) et par "npm run seed".

import { randomBytes } from 'node:crypto';
import { readBooks, writeBooks } from '../config/db.js';

const DEMO_BOOKS = [
  {
    title: 'Le Petit Prince',
    author: 'Antoine de Saint-Exupéry',
    description: 'Un aviateur rencontre un petit prince venu d’une autre planète. Un conte philosophique sur l’amitié et le regard.',
    genre: 'Fiction',
    price: 12.5,
    publishedYear: 1943,
    imageUrl: '',
  },
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    description: 'Manuel de référence pour écrire du code lisible, maintenable et professionnel.',
    genre: 'Science',
    price: 39.9,
    publishedYear: 2008,
    imageUrl: '',
  },
  {
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    description: 'Une histoire brève de l’espèce humaine, de la préhistoire à nos jours.',
    genre: 'Histoire',
    price: 24.0,
    publishedYear: 2011,
    imageUrl: '',
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    description: 'Sur la planète Arrakis, la lutte pour l’épice la plus précieuse de l’univers.',
    genre: 'Fantastique',
    price: 22.5,
    publishedYear: 1965,
    imageUrl: '',
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    description: 'Comment créer de bonnes habitudes et se débarrasser des mauvaises, une petite étape à la fois.',
    genre: 'Non-fiction',
    price: 19.9,
    publishedYear: 2018,
    imageUrl: '',
  },
  {
    title: 'Les Misérables',
    author: 'Victor Hugo',
    description: 'Le parcours de Jean Valjean, ancien forçat devenu maire, dans la France du XIXe siècle.',
    genre: 'Fiction',
    price: 15.0,
    publishedYear: 1862,
    imageUrl: '',
  },
];

export async function seedBooks() {
  let books = [];

  // Si le fichier n'existe pas encore, on part d'un tableau vide.
  try {
    books = await readBooks();
  } catch {
    books = [];
  }

  // On ne remplit que si la base est vide : on ne remplace pas les données de l'utilisateur.
  if (books.length > 0) return;

  const now = Date.now();
  const seeded = DEMO_BOOKS.map((book, index) => ({
    _id: randomBytes(12).toString('hex'), // identifiant au format MongoDB (24 hex)
    ...book,
    // décalage de 1 seconde pour que le tri "newest" garde l'ordre de la liste
    createdAt: new Date(now - index * 1000).toISOString(),
    updatedAt: new Date(now - index * 1000).toISOString(),
  }));

  await writeBooks(seeded);
  console.log(`🌱 ${DEMO_BOOKS.length} livres de démonstration insérés`);
}
