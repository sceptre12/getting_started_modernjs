import { Route, Routes } from '@modern-js/runtime/router';
import Home from '../src/exposed/Home';
import About from '../src/exposed/About';
import Contact from '../src/exposed/Contact';
import Signup from '../src/exposed/Signup';
import Login from '../src/exposed/Login';
import UserPage from './stubs/UserPage';

/** Routes this package mounts when it runs on its own (`pnpm --filter @funglr/mfe-entry dev|serve`). */
export function StandaloneRoutes() {
  return (
    <Routes>
      <Route path="/home" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/user/:userId" element={<UserPage />} />
    </Routes>
  );
}
