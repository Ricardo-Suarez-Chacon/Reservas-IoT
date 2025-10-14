import { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Button, 
  Alert, 
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import { 
  ExpandMore as ExpandMoreIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon 
} from '@mui/icons-material';
import { lugaresService, healthService } from '../../services/api';

export default function DebugPanel() {
  const [backendStatus, setBackendStatus] = useState<{
    health: 'loading' | 'success' | 'error';
    lugares: 'loading' | 'success' | 'error';
    healthData?: any;
    lugaresData?: any;
    errors?: any;
  }>({
    health: 'loading',
    lugares: 'loading'
  });

  const testBackend = async () => {
    setBackendStatus({
      health: 'loading',
      lugares: 'loading'
    });

    // Test Health endpoint
    try {
      const healthData = await healthService.check();
      setBackendStatus(prev => ({
        ...prev,
        health: 'success',
        healthData
      }));
    } catch (error) {
      setBackendStatus(prev => ({
        ...prev,
        health: 'error',
        errors: { ...prev.errors, health: error }
      }));
    }

    // Test Lugares endpoint
    try {
      const lugaresData = await lugaresService.getAllSimple();
      setBackendStatus(prev => ({
        ...prev,
        lugares: 'success',
        lugaresData
      }));
    } catch (error) {
      setBackendStatus(prev => ({
        ...prev,
        lugares: 'error',
        errors: { ...prev.errors, lugares: error }
      }));
    }
  };

  useEffect(() => {
    testBackend();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'loading':
        return <CircularProgress size={20} />;
      case 'success':
        return <CheckIcon color="success" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'success';
      case 'error':
        return 'error';
      default:
        return 'info';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        🔧 Panel de Diagnóstico Backend
      </Typography>

      <Box sx={{ mb: 2 }}>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={testBackend}
          disabled={backendStatus.health === 'loading' || backendStatus.lugares === 'loading'}
        >
          Refrescar Tests
        </Button>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        
        {/* Health Check */}
        <Paper elevation={2} sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            {getStatusIcon(backendStatus.health)}
            <Typography variant="h6">
              Health Endpoint (http://localhost:3000/health)
            </Typography>
          </Box>
          
          <Alert severity={getStatusColor(backendStatus.health) as any}>
            {backendStatus.health === 'loading' && 'Verificando conexión...'}
            {backendStatus.health === 'success' && 'Backend funcionando correctamente'}
            {backendStatus.health === 'error' && 'Error conectando al backend'}
          </Alert>

          {backendStatus.healthData && (
            <Accordion sx={{ mt: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Ver respuesta Health</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <pre style={{ fontSize: '12px', overflow: 'auto' }}>
                  {JSON.stringify(backendStatus.healthData, null, 2)}
                </pre>
              </AccordionDetails>
            </Accordion>
          )}

          {backendStatus.errors?.health && (
            <Accordion sx={{ mt: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Ver error Health</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <pre style={{ fontSize: '12px', overflow: 'auto', color: 'red' }}>
                  {JSON.stringify(backendStatus.errors.health, null, 2)}
                </pre>
              </AccordionDetails>
            </Accordion>
          )}
        </Paper>

        {/* Lugares Check */}
        <Paper elevation={2} sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            {getStatusIcon(backendStatus.lugares)}
            <Typography variant="h6">
              Lugares Endpoint (http://localhost:3000/booking/lugares)
            </Typography>
          </Box>
          
          <Alert severity={getStatusColor(backendStatus.lugares) as any}>
            {backendStatus.lugares === 'loading' && 'Cargando lugares...'}
            {backendStatus.lugares === 'success' && `Lugares cargados: ${Array.isArray(backendStatus.lugaresData) ? backendStatus.lugaresData.length : 'N/A'} items`}
            {backendStatus.lugares === 'error' && 'Error cargando lugares'}
          </Alert>

          {backendStatus.lugaresData && (
            <Accordion sx={{ mt: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Ver respuesta Lugares</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <pre style={{ fontSize: '12px', overflow: 'auto' }}>
                  {JSON.stringify(backendStatus.lugaresData, null, 2)}
                </pre>
              </AccordionDetails>
            </Accordion>
          )}

          {backendStatus.errors?.lugares && (
            <Accordion sx={{ mt: 2 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Ver error Lugares</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <pre style={{ fontSize: '12px', overflow: 'auto', color: 'red' }}>
                  {JSON.stringify(backendStatus.errors.lugares, null, 2)}
                </pre>
              </AccordionDetails>
            </Accordion>
          )}
        </Paper>

        {/* Instructions */}
        <Paper elevation={1} sx={{ p: 2, bgcolor: 'grey.50' }}>
          <Typography variant="h6" gutterBottom>
            📋 Instrucciones de Diagnóstico
          </Typography>
          <Typography variant="body2" component="div">
            <strong>Si Health falla:</strong>
            <ul>
              <li>Verificar que el backend esté ejecutándose en puerto 3000</li>
              <li>Verificar que el endpoint /health esté disponible</li>
              <li>Revisar CORS si hay errores de red</li>
            </ul>
            
            <strong>Si Lugares falla:</strong>
            <ul>
              <li>Verificar que el endpoint /booking/lugares esté implementado</li>
              <li>Verificar autenticación con API key</li>
              <li>Revisar estructura de respuesta del backend</li>
            </ul>
          </Typography>
        </Paper>
      </Box>
    </Box>
  );
}