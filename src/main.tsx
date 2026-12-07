import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import '@fontsource/archivo/latin-400.css';
import '@fontsource/archivo/latin-500.css';
import '@fontsource/archivo/latin-600.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/archivo/latin-800.css';
import './styles/global.css';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Outfits } from './pages/Outfits';
import { OutfitDetail } from './pages/OutfitDetail';
import { Closet } from './pages/Closet';
import { Sizes } from './pages/Sizes';
import { Saved } from './pages/Saved';
import { NotFound } from './pages/NotFound';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/outfits', element: <Outfits /> },
      { path: '/outfits/:number', element: <OutfitDetail /> },
      { path: '/closet', element: <Closet /> },
      { path: '/sizes', element: <Sizes /> },
      { path: '/saved', element: <Saved /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
