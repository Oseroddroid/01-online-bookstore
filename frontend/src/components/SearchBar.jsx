// Zone de recherche + filtres. Composant « contrôlé » :
// sa valeur vient des props et chaque changement remonte au parent (Home).

const GENRES = ['', 'Fiction', 'Non-fiction', 'Science', 'Histoire', 'Fantastique', 'Autre'];

export default function SearchBar({ search, genre, sort, onChange }) {
  // Une seule fonction pour tous les champs : on utilise l'attribut name de l'input.
  const handle = (event) => {
    const { name, value } = event.target;
    onChange(name, value);
  };

  return (
    <section className="search-bar">
      <input
        type="search"
        name="search"
        placeholder="Rechercher un titre ou un auteur…"
        value={search}
        onChange={handle}
        aria-label="Rechercher"
      />

      <select name="genre" value={genre} onChange={handle} aria-label="Filtrer par genre">
        {GENRES.map((item) => (
          <option key={item} value={item}>
            {item === '' ? 'Tous les genres' : item}
          </option>
        ))}
      </select>

      <select name="sort" value={sort} onChange={handle} aria-label="Trier">
        <option value="newest">Plus récents</option>
        <option value="title">Titre (A→Z)</option>
        <option value="priceAsc">Prix croissant</option>
        <option value="priceDesc">Prix décroissant</option>
      </select>
    </section>
  );
}
