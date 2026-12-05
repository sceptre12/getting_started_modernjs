import { useAuth } from '../auth';
import { AppRoutes } from './AppRoutes';
import { Footer } from './Footer';
import { Header } from './Header';

export function Shell() {
  const auth = useAuth();
  return (
    <>
      <Header auth={auth} />
      <AppRoutes auth={auth} />
      <Footer auth={auth} />
    </>
  );
}
