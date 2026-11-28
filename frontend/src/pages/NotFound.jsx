// Page 404 côté frontend (route "*" dans App.jsx).

import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="not-found">
      <h1>404</h1>
      <p>Cette page n’existe pas.</p>
      <Link to="/" className="btn">Retour au catalogue</Link>
    </div>
  );
}
