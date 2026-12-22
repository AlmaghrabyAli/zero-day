import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { PresenterProvider } from './context/PresenterContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { GameProgressProvider } from './context/GameProgressContext.jsx';
import { router } from './routes.jsx';

export default function App() {
  return (
    <ThemeProvider>
      <PresenterProvider>
        <ToastProvider>
          <GameProgressProvider>
            <RouterProvider router={router} />
          </GameProgressProvider>
        </ToastProvider>
      </PresenterProvider>
    </ThemeProvider>
  );
}
