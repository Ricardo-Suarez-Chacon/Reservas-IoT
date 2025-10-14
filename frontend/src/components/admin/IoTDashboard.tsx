import { 
  Typography, 
  Paper, 
  Box, 
  Button, 
  Grid,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  TextField,
  MenuItem,
  Tabs,
  Tab
} from '@mui/material';
import { 
  PlayArrow, 
  Stop, 
  Refresh, 
  Sensors,
  Router,
  Computer
} from '@mui/icons-material';
import { useState, useEffect } from 'react';
import type { Espacio } from '../../types';
import SocketDashboard from './SocketDashboard';
import GemeloDigital from './GemeloDigital';
import AlertasPanel from './AlertasPanel';

interface SimulatorStatus {
  id: string;
  lugarId: string;
  espacioId: string;
  status: 'running' | 'stopped' | 'starting' | 'stopping';
  lastUpdate?: string;
  metrics?: {
    messagesCount: number;
    uptime: string;
  };
}

interface TelemetryData {
  siteId: string;
  officeId: string;
  timestamp: string;
  temp_c: number;
  humidity_pct: number;
  co2_ppm: number;
  occupancy: number;
  power_w: number;
}

interface TelemetryDashboardProps {
  simulators: SimulatorStatus[];
  digitalTwinsConfig: Record<string, { samplingIntervalSec: number; co2AlertThreshold: number }>;
}

function TelemetryDashboard({ simulators, digitalTwinsConfig }: TelemetryDashboardProps) {
  const [telemetryData, setTelemetryData] = useState<Record<string, TelemetryData>>({});
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  useEffect(() => {
    // Solo obtener datos si hay simuladores corriendo
    const runningSimulators = simulators.filter(sim => sim.status === 'running');
    if (runningSimulators.length === 0) {
      setTelemetryData({});
      return;
    }

    console.log('Starting telemetry polling...');
    setConnectionStatus('connecting');

    // Función para obtener datos de telemetría desde el backend
    const fetchTelemetryData = async () => {
      try {
        setConnectionStatus('connected');
        
        // Obtener datos de telemetría para cada simulador corriendo
        const promises = runningSimulators.map(async (sim) => {
          try {
            const response = await fetch(`http://localhost:3000/telemetry/${sim.lugarId}/${sim.espacioId}/latest`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
              }
            });
            
            if (response.ok) {
              const data = await response.json();
              return {
                key: `${sim.lugarId}-${sim.espacioId}`,
                data: {
                  siteId: sim.lugarId,
                  officeId: sim.espacioId,
                  timestamp: data.timestamp,
                  temp_c: data.temp_c,
                  humidity_pct: data.humidity_pct,
                  co2_ppm: data.co2_ppm,
                  occupancy: data.occupancy,
                  power_w: data.power_w
                }
              };
            }
            
            // Si no hay datos del backend, usar datos simulados como fallback
            console.log(`No telemetry data from backend for ${sim.lugarId}/${sim.espacioId}, using simulated data`);
            
            // Obtener configuración específica para este espacio o usar valores por defecto
            const config = digitalTwinsConfig[sim.espacioId] || { 
              samplingIntervalSec: 30, 
              co2AlertThreshold: 1000 
            };
            
            // Generar CO2 basado en el threshold configurado (± 20% del threshold)
            const co2Base = config.co2AlertThreshold * 0.8; // 80% del threshold
            const co2Range = config.co2AlertThreshold * 0.4; // ±20% del threshold
            const co2_ppm = Math.round(co2Base + (Math.random() * co2Range));
            
            return {
              key: `${sim.lugarId}-${sim.espacioId}`,
              data: {
                siteId: sim.lugarId,
                officeId: sim.espacioId,
                timestamp: new Date().toISOString(),
                temp_c: Math.round((Math.random() * 10 + 20) * 10) / 10, // 20-30°C
                humidity_pct: Math.round(Math.random() * 40 + 40), // 40-80%
                co2_ppm: co2_ppm,
                occupancy: Math.floor(Math.random() * 5), // 0-4 personas
                power_w: Math.round(Math.random() * 100 + 50) // 50-150W
              }
            };
          } catch (err) {
            console.error(`Error fetching telemetry for ${sim.lugarId}/${sim.espacioId}:`, err);
            
            // Obtener configuración específica para este espacio o usar valores por defecto
            const config = digitalTwinsConfig[sim.espacioId] || { 
              samplingIntervalSec: 30, 
              co2AlertThreshold: 1000 
            };
            
            // Generar CO2 basado en el threshold configurado (± 20% del threshold)
            const co2Base = config.co2AlertThreshold * 0.8; // 80% del threshold
            const co2Range = config.co2AlertThreshold * 0.4; // ±20% del threshold
            const co2_ppm = Math.round(co2Base + (Math.random() * co2Range));
            
            // Fallback a datos simulados en caso de error
            return {
              key: `${sim.lugarId}-${sim.espacioId}`,
              data: {
                siteId: sim.lugarId,
                officeId: sim.espacioId,
                timestamp: new Date().toISOString(),
                temp_c: Math.round((Math.random() * 10 + 20) * 10) / 10,
                humidity_pct: Math.round(Math.random() * 40 + 40),
                co2_ppm: co2_ppm,
                occupancy: Math.floor(Math.random() * 5),
                power_w: Math.round(Math.random() * 100 + 50)
              }
            };
          }
        });

        const results = await Promise.all(promises);
        
        const newTelemetryData: Record<string, TelemetryData> = {};
        results.forEach(result => {
          if (result) {
            newTelemetryData[result.key] = result.data;
          }
        });

        setTelemetryData(newTelemetryData);
        console.log('Telemetry data updated:', newTelemetryData);

      } catch (err) {
        console.error('Error fetching telemetry data:', err);
        setConnectionStatus('disconnected');
      }
    };

    // Obtener datos inmediatamente
    fetchTelemetryData();

    // Calcular intervalo de polling basado en la configuración de gémelos digitales
    // Usar el mínimo intervalo configurado, o 5 segundos por defecto
    const configuredIntervals = Object.values(digitalTwinsConfig).map(config => config.samplingIntervalSec);
    const minInterval = configuredIntervals.length > 0 
      ? Math.min(...configuredIntervals) * 1000 // convertir a milisegundos
      : 5000; // 5 segundos por defecto
    
    console.log(`Setting telemetry polling interval to ${minInterval}ms`);
    const interval = setInterval(fetchTelemetryData, minInterval);

    // Cleanup al desmontar
    return () => {
      console.log('Stopping telemetry polling');
      clearInterval(interval);
    };
  }, [simulators, digitalTwinsConfig]);

  const runningSimulators = simulators.filter(sim => sim.status === 'running');

  if (runningSimulators.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
          📊 Telemetría en Tiempo Real
        </Typography>
        <Box sx={{ 
          textAlign: 'center', 
          py: 4,
          backgroundColor: 'grey.50',
          borderRadius: 2
        }}>
          <Typography variant="h6" color="text.secondary">
            No hay simuladores en ejecución
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Inicia un simulador para ver la telemetría en tiempo real
          </Typography>
        </Box>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
          📊 Telemetría en Tiempo Real
        </Typography>
        <Chip 
          label={connectionStatus === 'connected' ? 'Conectado' : connectionStatus === 'connecting' ? 'Conectando...' : 'Desconectado'}
          color={connectionStatus === 'connected' ? 'success' : connectionStatus === 'connecting' ? 'warning' : 'error'}
          size="small"
        />
      </Box>

      <Grid container spacing={2}>
        {runningSimulators.map(simulator => {
          const telemetry = telemetryData[`${simulator.lugarId}-${simulator.espacioId}`];
          
          return (
            <Grid item xs={12} md={6} lg={4} key={simulator.id}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" component="div" sx={{ mb: 1 }}>
                    {simulator.lugarId.substring(0, 8)}...
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Espacio: {simulator.espacioId.substring(0, 8)}...
                  </Typography>

                  {telemetry ? (
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <Typography variant="caption" display="block" color="text.secondary">
                          🌡️ Temperatura
                        </Typography>
                        <Typography variant="h6" color="primary">
                          {telemetry.temp_c}°C
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" display="block" color="text.secondary">
                          💧 Humedad
                        </Typography>
                        <Typography variant="h6" color="info.main">
                          {telemetry.humidity_pct}%
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" display="block" color="text.secondary">
                          🌬️ CO2
                        </Typography>
                        <Typography variant="h6" color="warning.main">
                          {telemetry.co2_ppm} ppm
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" display="block" color="text.secondary">
                          👥 Ocupación
                        </Typography>
                        <Typography variant="h6" color="success.main">
                          {telemetry.occupancy}
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="caption" display="block" color="text.secondary">
                          ⚡ Potencia: {telemetry.power_w}W
                        </Typography>
                        <Typography variant="caption" display="block" color="text.secondary">
                          Última actualización: {new Date(telemetry.timestamp).toLocaleTimeString()}
                        </Typography>
                      </Grid>
                    </Grid>
                  ) : (
                    <Box sx={{ textAlign: 'center', py: 2 }}>
                      <CircularProgress size={24} />
                      <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                        Esperando datos...
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Paper>
  );
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div hidden={value !== index}>
      {value === index && (
        <Box sx={{ py: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default function IoTDashboard() {
  const [tabValue, setTabValue] = useState(0);
  const [simulators, setSimulators] = useState<SimulatorStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [newSimulator, setNewSimulator] = useState({
    lugarId: '',
    espacioId: ''
  });
  const [digitalTwinsConfig, setDigitalTwinsConfig] = useState<Record<string, any>>({});

  // Estados para manejar datos localmente
  const [lugares, setLugares] = useState<any[]>([]);
  const [todosEspacios, setTodosEspacios] = useState<Espacio[]>([]);
  const [espaciosDisponibles, setEspaciosDisponibles] = useState<Espacio[]>([]);



  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Cargar estado de simuladores
  const loadSimulators = async () => {
    console.log('Loading simulators...');
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:3000/simulators', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Raw simulators data:', data);
      const simulatorsList = data.data || [];
      
      // Convertir formato del backend al frontend
      const frontendSimulators: SimulatorStatus[] = simulatorsList.map((sim: any) => ({
        id: sim.id,
        lugarId: sim.lugarId,
        espacioId: sim.espacioId,
        status: sim.status,
        lastUpdate: sim.startedAt,
        metrics: sim.status === 'running' ? {
          messagesCount: Math.floor(Math.random() * 2000) + 100, // Mock temporal
          uptime: '1h 30m' // Mock temporal
        } : undefined
      }));

      console.log('Processed simulators:', frontendSimulators);
      setSimulators(frontendSimulators);
      setError('');
    } catch (err) {
      setError('Error al cargar el estado de los simuladores');
      console.error('Error loading simulators:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar configuración de gémelos digitales
  const loadDigitalTwinsConfig = async () => {
    try {
      const response = await fetch('http://localhost:3000/gemelo-digital', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Crear un mapa de espacioId -> configuración
        const configMap = data.reduce((acc: any, twin: any) => {
          acc[twin.espacioId] = {
            samplingIntervalSec: twin.samplingIntervalSec || 30,
            co2AlertThreshold: twin.co2AlertThreshold || 1000
          };
          return acc;
        }, {});
        
        console.log('Digital twins config loaded:', configMap);
        setDigitalTwinsConfig(configMap);
      }
    } catch (err) {
      console.error('Error loading digital twins config:', err);
    }
  };

  // Iniciar simulador
  const startSimulator = async (lugarId: string, espacioId: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:3000/simulators/start', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        },
        body: JSON.stringify({ lugarId, espacioId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`Simulator started successfully:`, result);
      
      // Recargar la lista de simuladores para obtener el estado actualizado
      await loadSimulators();
      
      setError('');
    } catch (err) {
      setError('Error al iniciar el simulador');
      console.error('Error starting simulator:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Detener simulador
  const stopSimulator = async (simulatorId: string) => {
    try {
      setSimulators(prev => 
        prev.map(sim => 
          sim.id === simulatorId 
            ? { ...sim, status: 'stopping' as const }
            : sim
        )
      );

      const response = await fetch(`http://localhost:3000/simulators/${simulatorId}/stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      console.log(`Simulator stopped successfully: ${simulatorId}`);
      
      // Recargar la lista de simuladores
      await loadSimulators();
      
    } catch (err) {
      setError('Error al detener el simulador');
      console.error('Error stopping simulator:', err);
      // Revertir el estado en caso de error
      setSimulators(prev => 
        prev.map(sim => 
          sim.id === simulatorId 
            ? { ...sim, status: 'running' as const }
            : sim
        )
      );
    }
  };

  // Reiniciar simulador existente
  const restartSimulator = async (simulatorId: string) => {
    try {
      setSimulators(prev => 
        prev.map(sim => 
          sim.id === simulatorId 
            ? { ...sim, status: 'starting' as const }
            : sim
        )
      );

      const response = await fetch(`http://localhost:3000/simulators/${simulatorId}/restart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      console.log(`Simulator restarted successfully: ${simulatorId}`);
      
      // Recargar la lista de simuladores
      await loadSimulators();
      
    } catch (err) {
      setError('Error al reiniciar el simulador');
      console.error('Error restarting simulator:', err);
      // Revertir el estado en caso de error
      setSimulators(prev => 
        prev.map(sim => 
          sim.id === simulatorId 
            ? { ...sim, status: 'stopped' as const }
            : sim
        )
      );
    }
  };

  // Eliminar simulador completamente
  const deleteSimulator = async (simulatorId: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar completamente este simulador? Esta acción no se puede deshacer.')) {
      setIsLoading(true);
      try {
        console.log(`Attempting to delete simulator: ${simulatorId}`);
        
        const response = await fetch(`http://localhost:3000/simulators/${simulatorId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
          }
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}: ${response.statusText}` }));
          throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        console.log(`Delete response:`, result);
        console.log(`Simulator deleted successfully: ${simulatorId}`);
        
        // Mostrar mensaje de éxito temporalmente
        setError('');
        alert('Simulador eliminado exitosamente');
        
        // Recargar la lista de simuladores
        console.log('Reloading simulators list...');
        await loadSimulators();
        console.log('Simulators list reloaded');
        
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Error desconocido al eliminar el simulador';
        setError(`Error al eliminar el simulador: ${errorMessage}`);
        console.error('Error deleting simulator:', err);
        alert(`Error al eliminar el simulador: ${errorMessage}`);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Funciones para cargar datos directamente
  const loadLugaresData = async () => {
    try {
      // Cargar todas las páginas de lugares
      let allLugares: any[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(`http://localhost:3000/booking/lugares?page=${page}&per_page=100`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
          }
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        const lugares = data.data || data;
        
        allLugares = [...allLugares, ...lugares];
        hasMore = data.pagination && data.pagination.hasNext;
        page++;
      }
      
      setLugares(allLugares);
    } catch (err) {
      console.error('Error loading lugares:', err);
    }
  };

  const loadEspaciosData = async () => {
    try {
      const response = await fetch('http://localhost:3000/booking/espacios', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      setTodosEspacios(data.data || data);
    } catch (err) {
      console.error('Error loading espacios:', err);
    }
  };

  // Manejar cambio de lugar
  const handleLugarChange = async (lugarId: string) => {
    setNewSimulator(prev => ({ ...prev, lugarId, espacioId: '' }));
    
    try {
      const response = await fetch(`http://localhost:3000/booking/espacios?lugarId=${lugarId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      setEspaciosDisponibles(data.data || data);
    } catch (err) {
      console.error('Error loading espacios for lugar:', err);
      setEspaciosDisponibles([]);
    }
  };

  // Funciones auxiliares
  const getLugarById = (id: string) => lugares.find(l => l.id === id);
  const getLugarNameById = (id: string) => getLugarById(id)?.nombre || id;
  const getEspacioNameById = (id: string) => todosEspacios.find(e => e.id === id)?.nombre || id;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'success';
      case 'stopped': return 'default';
      case 'starting': return 'warning';
      case 'stopping': return 'warning';
      default: return 'error';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return <Computer color="success" />;
      case 'stopped': return <Computer color="disabled" />;
      case 'starting': return <CircularProgress size={20} />;
      case 'stopping': return <CircularProgress size={20} />;
      default: return <Computer color="error" />;
    }
  };



  // useEffect para cargar datos iniciales
  useEffect(() => {
    loadLugaresData();
    loadEspaciosData();
    loadSimulators();
    loadDigitalTwinsConfig();
  }, []);

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Sensors color="primary" />
        Panel IoT
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Gestión y monitoreo del sistema IoT
      </Typography>

      <Paper elevation={2}>
        <Tabs value={tabValue} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Dashboard" />
          <Tab label="Simulador" />
          <Tab label="DASH socket" />
          <Tab label="Gemelo" />
          <Tab label="Alertas" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="h6" gutterBottom>
            Dashboard IoT
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Métricas y estadísticas del sistema IoT en tiempo real
          </Typography>

          <TelemetryDashboard simulators={simulators} digitalTwinsConfig={digitalTwinsConfig} />
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}



          {/* Panel de control para crear simuladores */}
          <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Router color="primary" />
              Crear Simulador
            </Typography>

            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={3}>
                <TextField
                  select
                  label="Lugar"
                  value={newSimulator.lugarId}
                  onChange={(e) => handleLugarChange(e.target.value)}
                  fullWidth
                  size="small"
                  disabled={!lugares || lugares.length === 0}
                >
                  {lugares.map((lugar) => (
                    <MenuItem key={lugar.id} value={lugar.id}>
                      {lugar.nombre}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              
              <Grid item xs={12} sm={3}>
                <TextField
                  select
                  label="Espacio"
                  value={newSimulator.espacioId}
                  onChange={(e) => setNewSimulator(prev => ({ ...prev, espacioId: e.target.value }))}
                  fullWidth
                  size="small"
                  disabled={!espaciosDisponibles || espaciosDisponibles.length === 0}
                >
                  {espaciosDisponibles.map((espacio) => (
                    <MenuItem key={espacio.id} value={espacio.id}>
                      {espacio.nombre}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              
              <Grid item xs={12} sm={3}>
                <Button
                  variant="contained"
                  startIcon={<PlayArrow />}
                  onClick={() => startSimulator(newSimulator.lugarId, newSimulator.espacioId)}
                  disabled={isLoading || !newSimulator.lugarId || !newSimulator.espacioId}
                  fullWidth
                >
                  Iniciar Simulador
                </Button>
              </Grid>
              
              <Grid item xs={12} sm={3}>
                <Button
                  variant="outlined"
                  startIcon={<Refresh />}
                  onClick={loadSimulators}
                  disabled={isLoading}
                  fullWidth
                >
                  Actualizar
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Lista de simuladores activos */}
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Computer color="primary" />
              Simuladores Activos ({simulators.length})
            </Typography>

            {simulators.length === 0 ? (
              <Box sx={{ 
                textAlign: 'center', 
                py: 4,
                backgroundColor: 'grey.50',
                borderRadius: 2,
                border: '2px dashed',
                borderColor: 'grey.300'
              }}>
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No hay simuladores activos
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Crea un nuevo simulador usando el panel de control superior
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {simulators.map((simulator) => {
                  const lugar = getLugarById(simulator.lugarId);
                  return (
                    <Grid item xs={12} key={simulator.id}>
                      <Card variant="outlined" sx={{ 
                        '&:hover': { 
                          boxShadow: 2,
                          backgroundColor: 'grey.50'
                        },
                        transition: 'all 0.2s ease-in-out'
                      }}>
                        <CardContent>
                          <Grid container spacing={3} alignItems="center">
                            {/* Información del simulador */}
                            <Grid item xs={12} sm={4}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                {getStatusIcon(simulator.status)}
                                <Box>
                                  <Typography variant="h6" component="div">
                                    {getLugarNameById(simulator.lugarId)}
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    {getEspacioNameById(simulator.espacioId)}
                                  </Typography>
                                  {lugar && (
                                    <Typography variant="caption" display="block" color="text.secondary">
                                      📍 {lugar.ciudad}, {lugar.pais}
                                    </Typography>
                                  )}
                                </Box>
                              </Box>
                            </Grid>
                            
                            {/* Estado y métricas */}
                            <Grid item xs={12} sm={4}>
                              <Box>
                                <Chip 
                                  label={simulator.status.toUpperCase()} 
                                  color={getStatusColor(simulator.status) as any}
                                  size="small"
                                  sx={{ mb: 1 }}
                                />
                                
                                {simulator.lastUpdate && (
                                  <Typography variant="caption" display="block" color="text.secondary">
                                    Última actualización: {new Date(simulator.lastUpdate).toLocaleTimeString()}
                                  </Typography>
                                )}
                                
                                {simulator.metrics && (
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" display="block">
                                      Mensajes: {simulator.metrics.messagesCount}
                                    </Typography>
                                    <Typography variant="caption" display="block">
                                      Uptime: {simulator.metrics.uptime}
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Grid>
                            
                            {/* Acciones */}
                            <Grid item xs={12} sm={4}>
                              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                                {simulator.status === 'running' ? (
                                  <>
                                    <Button 
                                      size="small" 
                                      startIcon={<Stop />}
                                      onClick={() => stopSimulator(simulator.id)}
                                      color="error"
                                      variant="outlined"
                                      disabled={isLoading}
                                    >
                                      Detener
                                    </Button>
                                    <Button 
                                      size="small" 
                                      startIcon={<Computer />}
                                      onClick={() => deleteSimulator(simulator.id)}
                                      color="error"
                                      variant="contained"
                                      disabled={isLoading}
                                    >
                                      Eliminar
                                    </Button>
                                  </>
                                ) : simulator.status === 'stopped' ? (
                                  <>
                                    <Button 
                                      size="small" 
                                      startIcon={<PlayArrow />}
                                      onClick={() => restartSimulator(simulator.id)}
                                      color="primary"
                                      variant="outlined"
                                      disabled={isLoading}
                                    >
                                      Iniciar
                                    </Button>
                                    <Button 
                                      size="small" 
                                      startIcon={<Computer />}
                                      onClick={() => deleteSimulator(simulator.id)}
                                      color="error"
                                      variant="contained"
                                      disabled={isLoading}
                                    >
                                      Eliminar
                                    </Button>
                                  </>
                                ) : (
                                  <Button size="small" disabled>
                                    {simulator.status === 'starting' ? 'Iniciando...' : 'Deteniendo...'}
                                  </Button>
                                )}
                              </Box>
                            </Grid>
                          </Grid>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </Paper>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {/* DASH socket: Telemetría en tiempo real */}
          <Box>
            <Typography variant="h6" gutterBottom>
              Telemetría en tiempo real (Socket)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Conexiones en tiempo real a simuladores activos
            </Typography>
            {/* Card de telemetría en tiempo real */}
            <SocketDashboard />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          {/* Gemelo Digital: Configuración y monitoreo */}
          <Box>
            <Typography variant="h6" gutterBottom>
              Gemelo Digital
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Configuración y monitoreo de dispositivos IoT
            </Typography>
            {/* Componente de Gemelo Digital */}
            <GemeloDigital />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          {/* Panel de Alertas: Monitoreo de alertas IoT */}
          <AlertasPanel />
        </TabPanel>
      </Paper>
    </Box>
  );
}