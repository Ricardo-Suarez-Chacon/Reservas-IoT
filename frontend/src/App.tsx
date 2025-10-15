import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { RecoilRoot } from 'recoil';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@mui/material/styles';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from './theme';
import { ROUTES } from './utils/constants';
import ErrorBoundary from './components/common/ErrorBoundary';


// Configuración del cliente de React Query para caching optimizado
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // Los datos son "frescos" por 5 minutos
      gcTime: 10 * 60 * 1000, // Mantener en cache por 10 minutos
      retry: 2, // Reintentar 2 veces en caso de error
      refetchOnWindowFocus: false, // No recargar al volver a la ventana
    },
    mutations: {
      retry: 1, // Reintentar mutaciones 1 vez
    },
  },
});

// Lazy loading de páginas para mejor rendimiento
const UserPage = lazy(() => import('./pages/UserPage.tsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.tsx'));

// Componente de loading personalizado
const PageLoader = () => (
  <Box sx={{ 
    display: 'flex', 
    flexDirection: 'column',
    justifyContent: 'center', 
    alignItems: 'center', 
    height: '100vh',
    gap: 2
  }}>
    <CircularProgress size={60} />
    <Typography variant="h6" color="text.secondary">
      Cargando...
    </Typography>
  </Box>
);

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RecoilRoot>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <Router>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Redirect root to user page */}
                  <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.USER} replace />} />
                  
                  {/* User page - crear reservas */}
                  <Route path={ROUTES.USER} element={<UserPage />} />
                  
                  {/* Admin page - gestión completa + IoT */}
                  <Route path={ROUTES.ADMIN} element={<AdminPage />} />
                  
                  {/* Catch all - redirect to user */}
                  <Route path="*" element={<Navigate to={ROUTES.USER} replace />} />
                </Routes>
              </Suspense>
            </Router>
          </ThemeProvider>
        </RecoilRoot>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
