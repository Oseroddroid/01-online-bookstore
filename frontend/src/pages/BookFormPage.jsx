// Page qui héberge le formulaire, en mode création OU édition.
// Le mode est passé par App.jsx : <BookFormPage mode="create" /> ou "edit".

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BookForm from '../components/BookForm.jsx';
import { fetchBook } from '../api/books';
import { useBooks } from '../context/BookContext.jsx';

export default function BookFormPage({ mode }) {
  const { id } = useParams(); //undefined en mode création
  const navigate = useNavigate(); // permet de rediriger après enregistrement
  const { addBook, editBook } = useBooks();

  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (mode !== 'edit') return; // rien à charger en mode création

    fetchBook(id)
      .then(setInitialValues)
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  async function handleSubmit(values) {
    if (mode === 'create') {
      await addBook(values);
    } else {
      await editBook(id, values);
    }
    navigate('/'); // retour au catalogue une fois l'API OK
  }

  if (loading) return <p className="empty-state">Chargement du livre…</p>;
  if (loadError) return <p className="alert alert-error">{loadError}</p>;

  return (
    <div className="form-page">
      <h1>{mode === 'create' ? 'Ajouter un livre' : 'Modifier le livre'}</h1>
      <p className="form-subtitle">
        {mode === 'create'
          ? 'Remplissez les informations puis enregistrez.'
          : 'Les champs sont pré-remplis avec les valeurs actuelles.'}
      </p>

      {/* key force un nouveau montage du formulaire quand on passe d'un livre à l'autre. */}
      <BookForm
        key={id || 'new'}
        initialValues={initialValues}
        submitLabel={mode === 'create' ? 'Créer le livre' : 'Enregistrer les modifications'}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
