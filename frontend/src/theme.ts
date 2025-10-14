import { createTheme } from '@mui/material/styles';

// Tema MUI personalizado
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5e5f5fff',
    },
    secondary: {
      main: '#e67099ff',
    },
    background: {
      default: '#fafafa',
      paper: '#ffffff',
    },
    grey: {
      50: '#fafafa',
      100: '#f5f5f5',
      200: '#eeeeee',
      300: '#e0e0e0',
      400: '#bdbdbd',
      500: '#9e9e9e',
      600: '#757575',
      700: '#616161',
      800: '#424242',
      900: '#212121',
    },
  },
  typography: {
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
  },
  components: {
    // Optimizaciones de componentes MUI
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', // Evitar transformación de texto
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)', // Sombra consistente
        },
      },
    },
  },
});