// Routeur : associe une URL + une méthode HTTP à un contrôleur.
// Préfixe ajouté dans app.js : /api/books

import express from 'express';
import {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} from '../controllers/bookController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

// router.route('/') regroupe les deux verbes sur la même URL.
router.route('/').get(asyncHandler(getBooks)).post(asyncHandler(createBook));

// :id est un paramètre dynamique : /api/books/665f... -> req.params.id
router
  .route('/:id')
  .get(asyncHandler(getBookById))
  .put(asyncHandler(updateBook))
  .delete(asyncHandler(deleteBook));

export default router;
