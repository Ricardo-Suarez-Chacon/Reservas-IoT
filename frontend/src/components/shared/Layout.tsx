import { AppBar, Toolbar, Typography, Button, Container, Box } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

export default function Layout({ children, title }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const isUserPage = location.pathname === ROUTES.USER;
  const isAdminPage = location.pathname === ROUTES.ADMIN;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>
          
          {/* Navigation buttons */}
          <Button 
            color={isUserPage ? 'secondary' : 'inherit'} 
            onClick={() => navigate(ROUTES.USER)}
            variant={isUserPage ? 'outlined' : 'text'}
          >
            Crear Reserva
          </Button>
          
          <Button 
            color={isAdminPage ? 'secondary' : 'inherit'} 
            onClick={() => navigate(ROUTES.ADMIN)}
            variant={isAdminPage ? 'outlined' : 'text'}
            sx={{ ml: 1 }}
          >
            Admin
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} sx={{ mt: 4, mb: 4, flex: 1 }}>
        {children}
      </Container>
    </Box>
  );
}