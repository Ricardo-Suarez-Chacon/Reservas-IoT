import { Box, Typography, Alert, CircularProgress } from '@mui/material';
import Layout from '../components/shared/Layout';
import { TelemetryCard } from '../components/TelemetryCard';
import { useIoTRealtime } from '../hooks/useIoTRealtime';

// IDs para la suscripción. Idealmente, estos vendrían de la URL o de la selección del usuario.
const LUGAR_ID_FIJO = '74f5a6e9-eeb9-4f83-861b-0b95b1685838';
const ESPACIO_ID_FIJO = 'bcdad099-4293-414b-86b8-60b09c105884';

export default function IoTDashboardPage() {
  const { isConnected, telemetryData, lastUpdate } = useIoTRealtime({
    lugarId: LUGAR_ID_FIJO,
    espacioId: ESPACIO_ID_FIJO,
  });

  return (
    <Layout title="Gestión y monitoreo del sistema IoT">
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Dashboard IoT
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
          Métricas y estadísticas del sistema IoT en tiempo real
        </Typography>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          {!isConnected ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 3, width: '100%' }}>
              <CircularProgress size={24} />
              <Typography>Conectando...</Typography>
            </Box>
          ) : !telemetryData ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 3, width: '100%' }}>
              <CircularProgress size={24} color="secondary" />
              <Typography>Esperando datos...</Typography>
            </Box>
          ) : (
            <TelemetryCard 
              data={telemetryData}
              isConnected={isConnected}
              lastUpdate={lastUpdate ?? new Date()}
            />
          )}
        </Box>

        <Typography variant="h6" sx={{ mt: 4, mb: 2 }}>
          Estado del Sistema
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2 }}>
          <Alert severity={isConnected ? 'success' : 'warning'}>
            WebSocket: {isConnected ? 'Conectado' : 'Desconectado'}
          </Alert>
          
          <Alert severity="success">
            Backend: Activo
          </Alert>
          
          <Alert severity="success">
            MQTT Broker: Activo
          </Alert>
        </Box>
      </Box>
    </Layout>
  );
}