import { lazy } from 'react';
import { Route, Routes } from 'react-router';

import { Layout } from './components/Layout';
import Home from './pages/Home';

// The home page loads first; the other pages load when they're opened.
const Play = lazy(() => import('./pages/play/PlayPage'));
const Stats = lazy(() => import('./pages/Stats'));
const Rules = lazy(() => import('./pages/Rules'));
const Story = lazy(() => import('./pages/Story'));
const NotFound = lazy(() => import('./pages/NotFound'));

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="play" element={<Play />} />
        <Route path="stats" element={<Stats />} />
        <Route path="rules" element={<Rules />} />
        <Route path="story" element={<Story />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
