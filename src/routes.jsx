import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { PageSkeleton } from './components/ui/Skeleton.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Algorithms = lazy(() => import('./pages/Algorithms.jsx'));
const AlgorithmPage = lazy(() => import('./pages/AlgorithmPage.jsx'));
const AttackLab = lazy(() => import('./pages/AttackLab.jsx'));
const CaesarBruteForce = lazy(() => import('./pages/CaesarBruteForce.jsx'));
const RsaFactoring = lazy(() => import('./pages/RsaFactoring.jsx'));
const SecretChat = lazy(() => import('./pages/SecretChat.jsx'));
const Game = lazy(() => import('./pages/Game.jsx'));
const SelfTest = lazy(() => import('./pages/SelfTest.jsx'));
const Timeline = lazy(() => import('./pages/Timeline.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function withSuspense(node) {
  return <Suspense fallback={<PageSkeleton />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: withSuspense(<Home />) },
      { path: 'algorithms', element: withSuspense(<Algorithms />) },
      { path: 'algorithms/:id', element: withSuspense(<AlgorithmPage />) },
      { path: 'algorithms/:id/:tab', element: withSuspense(<AlgorithmPage />) },
      { path: 'attack-lab', element: withSuspense(<AttackLab />) },
      {
        path: 'attack-lab/caesar-brute-force',
        element: withSuspense(<CaesarBruteForce />),
      },
      {
        path: 'attack-lab/rsa-factoring',
        element: withSuspense(<RsaFactoring />),
      },
      { path: 'secret-chat', element: withSuspense(<SecretChat />) },
      { path: 'game', element: withSuspense(<Game />) },
      { path: 'game/:missionId', element: withSuspense(<Game />) },
      { path: 'self-test', element: withSuspense(<SelfTest />) },
      { path: 'timeline', element: withSuspense(<Timeline />) },
      { path: 'about', element: withSuspense(<About />) },
      { path: 'settings', element: withSuspense(<Settings />) },
      { path: '*', element: withSuspense(<NotFound />) },
    ],
  },
]);
