// Routeur principal : associe une URL à une page.
// Les routes sont définies ici, pas dans main.jsx.

import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import BookDetail from './pages/BookDetail.jsx';
import BookFormPage from './pages/BookFormPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <Routes>
          {/* index = page affichée exactement sur "/" */}
          <Route path="/" element={<Home />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/add" element={<BookFormPage mode="create" />} />
          <Route path="/edit/:id" element={<BookFormPage mode="edit" />} />
          {/* * = toute URL non reconnue */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">Projet 01 — Librairie MERN · Fait maison ✍️</footer>
    </div>
  );
}
