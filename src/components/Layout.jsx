import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>ClipBook — Barber appointment booking</p>
      </footer>
    </div>
  );
}
