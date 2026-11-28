// Formulaire réutilisable pour l'ajout ET la modification.
// On change seulement les props (initialValues, submitLabel, onSubmit).

import { useState } from 'react';

// Même liste que dans le modèle backend : c'est volontaire, on verra en fiche
// comment éviter cette duplication avec une source partagée.
const GENRES = ['Fiction', 'Non-fiction', 'Science', 'Histoire', 'Fantastique', 'Autre'];

const EMPTY_FORM = {
  title: '',
  author: '',
  description: '',
  genre: 'Fiction',
  price: '',
  publishedYear: '',
  imageUrl: '',
};

// Field est défini HORS du composant principal.
// Si on le définissait à l'intérieur, React le recréerait à chaque frappe et
// l'input serait démonté/remonté -> perte du focus au clavier.
function Field({ name, label, type = 'text', placeholder = '', value, error, onChange, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || (
        <input
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
        />
      )}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function BookForm({ initialValues, submitLabel = 'Enregistrer', onSubmit }) {
  // useState avec fonction initialisatrice : calculée une seule fois au montage.
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initialValues || {}), // les valeurs existantes écrasent les valeurs vides
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Gestion générique des champs : l'attribut name de l'input donne la clé à modifier.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Validation côté client : elle évite un aller-retour inutile vers l'API.
  function validate() {
    const next = {};

    if (!form.title.trim()) next.title = 'Le titre est obligatoire';
    if (!form.author.trim()) next.author = 'L’auteur est obligatoire';
    if (!form.description.trim()) next.description = 'La description est obligatoire';

    const price = Number(form.price);
    if (form.price === '' || Number.isNaN(price) || price < 0) {
      next.price = 'Entrez un prix valide (≥ 0)';
    }

    const year = Number(form.publishedYear);
    const currentYear = new Date().getFullYear();
    if (form.publishedYear === '' || Number.isNaN(year) || year < 1450 || year > currentYear) {
      next.publishedYear = `Année entre 1450 et ${currentYear}`;
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault(); // empêche le rechargement de la page par le navigateur

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return; // on s'arrête s'il y a des erreurs

    setBusy(true);
    try {
      // Conversion explicite : les champs type="number" renvoient des chaînes.
      await onSubmit({
        ...form,
        price: Number(form.price),
        publishedYear: Number(form.publishedYear),
      });
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="book-form" onSubmit={handleSubmit} noValidate>
      <Field
        name="title"
        label="Titre *"
        placeholder="Ex. Dune"
        value={form.title}
        error={errors.title}
        onChange={handleChange}
      />
      <Field
        name="author"
        label="Auteur *"
        placeholder="Ex. Frank Herbert"
        value={form.author}
        error={errors.author}
        onChange={handleChange}
      />

      <Field name="genre" label="Genre" value={form.genre} error={errors.genre}>
        <select name="genre" value={form.genre} onChange={handleChange}>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </Field>

      <div className="field-row">
        <Field
          name="price"
          label="Prix (€) *"
          type="number"
          placeholder="19.90"
          value={form.price}
          error={errors.price}
          onChange={handleChange}
        />
        <Field
          name="publishedYear"
          label="Année de publication *"
          type="number"
          placeholder="1965"
          value={form.publishedYear}
          error={errors.publishedYear}
          onChange={handleChange}
        />
      </div>

      <Field
        name="imageUrl"
        label="URL de la couverture (facultatif)"
        placeholder="https://…"
        value={form.imageUrl}
        error={errors.imageUrl}
        onChange={handleChange}
      />

      <Field name="description" label="Description *" value={form.description} error={errors.description}>
        <textarea
          name="description"
          rows="5"
          value={form.description}
          placeholder="Présentez le livre en quelques lignes…"
          onChange={handleChange}
        />
      </Field>

      {errors.submit && <p className="alert alert-error">{errors.submit}</p>}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Enregistrement…' : submitLabel}
      </button>
    </form>
  );
}
