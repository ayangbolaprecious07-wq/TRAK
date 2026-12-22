import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { StartupScreen } from '@/components/ui/StartupScreen';
import { AuthProvider } from '@/features/auth/AuthContext';
import {
  applyThemeToDocument,
  getInitialTheme,
  ThemeContext,
} from '@/hooks/useTheme';
import { AppRoutes } from '@/routes/AppRoutes';
import type { ThemeMode } from '@/types/database';

export function App() {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <StartupScreen>
              <AppRoutes />
            </StartupScreen>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeContext.Provider>
  );
}

export default App;
