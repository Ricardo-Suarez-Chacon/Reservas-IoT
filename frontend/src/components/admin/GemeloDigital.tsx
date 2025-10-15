import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider
} from '@mui/material';
import {
  Settings,
  Sync,
  DeviceHub,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Refresh
} from '@mui/icons-material';

interface DigitalTwin {
  espacioId: string;
  espacioNombre: string;
  status: 'online' | 'offline';
  isDivergent: boolean;
  samplingIntervalSec: number;
  co2AlertThreshold: number;
  espacio?: {
    nombre: string;
  };
  lugar?: {
    nombre: string;
  };
}

interface ConfigUpdate {
  samplingIntervalSec: number;
  co2AlertThreshold: number;
}

export default function GemeloDigital() {
  const [digitalTwins, setDigitalTwins] = useState<DigitalTwin[]>([]);
  const [lugares, setLugares] = useState<any[]>([]);
  const [espacios, setEspacios] = useState<any[]>([]);
  const [simulators, setSimulators] = useState<any[]>([]);
  const [selectedLugar, setSelectedLugar] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingTwin, setEditingTwin] = useState<string | null>(null);
  const [configForm, setConfigForm] = useState<ConfigUpdate>({
    samplingIntervalSec: 30,
    co2AlertThreshold: 1000
  });

  // API Key para autenticación
  const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  // Cargar lugares y espacios (una sola vez)
  useEffect(() => {
    const fetchLugares = async () => {
      try {
        const res = await fetch('http://localhost:3000/booking/lugares?per_page=100', {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY
          }
        });
        const data = await res.json();
        setLugares(data.data || data);
      } catch (err) {
        setError('Error cargando lugares');
      }
    };

    const fetchEspacios = async () => {
      try {
        const res = await fetch('http://localhost:3000/booking/espacios?per_page=100', {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY
          }
        });
        const data = await res.json();
        setEspacios(data.data || data);
      } catch (err) {
        setError('Error cargando espacios');
      }
    };

    fetchLugares();
    fetchEspacios();
  }, []); // Solo ejecutar una vez

  // Cargar simuladores periódicamente (efecto separado)
  useEffect(() => {
    const fetchSimulators = async () => {
      try {
        const res = await fetch('http://localhost:3000/simulators', {
          headers: {
            'Content-Type': 'application/json',
            'X-API-KEY': API_KEY
          }
        });
        const data = await res.json();
        console.log('Simuladores cargados:', data.data || []);
        setSimulators(data.data || []);
      } catch (err) {
        console.error('Error cargando simuladores:', err);
        setSimulators([]); // Clear simulators on error
      }
    };

    // Cargar inmediatamente
    fetchSimulators();

    // Actualizar cada 10 segundos (reducido para menos spam)
    const simulatorInterval = setInterval(fetchSimulators, 10000);

    return () => {
      clearInterval(simulatorInterval);
    };
  }, []); // Solo configurar una vez

  // Cargar gemelos digitales
  const loadDigitalTwins = async (lugarId?: string) => {
    // No proceder si no tenemos datos básicos cargados
    if (lugares.length === 0 || espacios.length === 0) {
      console.log('Esperando que se carguen lugares y espacios...', {
        lugares: lugares.length,
        espacios: espacios.length
      });
      return;
    }

    setIsLoading(true);
    try {
      const url = lugarId 
        ? `http://localhost:3000/gemelo-digital?lugar_id=${lugarId}`
        : 'http://localhost:3000/gemelo-digital';
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Enriquecer datos con nombres de lugares y espacios Y estado real
      const enrichedTwins = (data.data || data || []).map((twin: any) => {
        const espacio = espacios.find(e => e.id === twin.espacioId);
        const lugar = espacio?.lugar || lugares.find(l => l.id === espacio?.lugarId);
        
        // Determinar estado real basándose en simuladores activos Y su estado
        const activeSimulator = simulators.find(s => s.espacioId === twin.espacioId && s.status === 'running');
        const actualStatus = activeSimulator ? 'online' : 'offline';
        
        console.log('Enriqueciendo twin:', {
          espacioId: twin.espacioId,
          espacioNombre: twin.espacioNombre,
          espacioEncontrado: espacio,
          espacioEncontradoNombre: espacio?.nombre,
          lugarEncontrado: lugar,
          lugarEncontradoNombre: lugar?.nombre,
          estadoOriginal: twin.status,
          estadoActual: actualStatus,
          simuladorActivo: activeSimulator,
          espaciosDisponibles: espacios.length,
          lugaresDisponibles: lugares.length
        });
        
        return {
          ...twin,
          status: actualStatus,
          lugar: lugar,
          espacio: espacio
        };
      });

      setDigitalTwins(enrichedTwins);
      setError('');
    } catch (err) {
      setError('Error al cargar gemelos digitales');
      console.error('Error loading digital twins:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Actualizar configuración del gemelo digital (usa espacioId como clave)
  const updateTwinConfig = async (espacioId: string, config: ConfigUpdate) => {
    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:3000/gemelo-digital/${espacioId}/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': API_KEY
        },
        body: JSON.stringify(config)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setSuccess('Configuración actualizada exitosamente');
      setEditingTwin(null);
      
      // Recargar datos
      await loadDigitalTwins(selectedLugar);
      
      return result;
    } catch (err: any) {
      setError('Error al actualizar configuración');
      console.error('Error updating config:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Crear nuevo gemelo digital para un espacio
  const createDigitalTwin = async (espacioId: string, config: ConfigUpdate) => {
    setIsLoading(true);
    try {
      // Usar el nuevo endpoint de inicialización
      const response = await fetch(`http://localhost:3000/gemelo-digital/${espacioId}/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': API_KEY
        },
        body: JSON.stringify({
          samplingIntervalSec: config.samplingIntervalSec,
          co2AlertThreshold: config.co2AlertThreshold
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setSuccess(`Gemelo digital creado exitosamente para espacio: ${result.data.espacioNombre}`);
      setEditingTwin(null);
      
      // Recargar datos para mostrar el nuevo gemelo
      await loadDigitalTwins(selectedLugar);
      
      return result;
      
    } catch (err: any) {
      setError('Error al crear gemelo digital: ' + (err.message || 'Error desconocido'));
      console.error('Error creating digital twin:', err);
      console.log('EspacioId que se intentó configurar:', espacioId);
    } finally {
      setIsLoading(false);
    }
  };

  // Forzar sincronización (usa espacioId como clave)
  const forceSyncTwin = async (espacioId: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:3000/gemelo-digital/${espacioId}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': API_KEY
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      setSuccess('Sincronización iniciada');
      
      // Recargar datos después de un pequeño delay
      setTimeout(() => loadDigitalTwins(selectedLugar), 2000);
      
    } catch (err: any) {
      setError('Error al sincronizar dispositivo');
      console.error('Error syncing twin:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers
  const handleLugarChange = (lugarId: string) => {
    setSelectedLugar(lugarId);
    if (lugarId) {
      loadDigitalTwins(lugarId);
    } else {
      loadDigitalTwins();
    }
  };

  const handleEditConfig = (twin: DigitalTwin) => {
    setEditingTwin(twin.espacioId); // Usar espacioId como clave
    setConfigForm({
      samplingIntervalSec: twin.samplingIntervalSec,
      co2AlertThreshold: twin.co2AlertThreshold
    });
  };

  const handleSaveConfig = async (espacioId: string) => {
    await updateTwinConfig(espacioId, configForm);
  };

  const handleCancelEdit = () => {
    setEditingTwin(null);
    setConfigForm({ samplingIntervalSec: 30, co2AlertThreshold: 1000 });
  };

  // Cargar inicialmente - Solo cuando se tienen espacios, lugares cargados por primera vez
  useEffect(() => {
    if (lugares.length > 0 && espacios.length > 0) {
      loadDigitalTwins();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugares.length, espacios.length]); // Solo depender de los lengths, no de los arrays completos

  // Actualizar estado cuando cambian los simuladores (pero no recargar constantemente)
  useEffect(() => {
    if (simulators.length >= 0 && digitalTwins.length > 0) { // >= 0 para permitir cero simuladores
      console.log('Actualizando estado basándose en simuladores:', simulators);
      setDigitalTwins(prev => prev.map(twin => {
        const activeSimulator = simulators.find(s => s.espacioId === twin.espacioId && s.status === 'running');
        console.log(`Twin ${twin.espacioId}: simulador activo (running) =`, activeSimulator);
        return {
          ...twin,
          status: activeSimulator ? 'online' as const : 'offline' as const
        };
      }));
    }
  }, [simulators.length, digitalTwins.length]); // Solo cuando cambie el número de simuladores/twins

  // Limpiar mensajes después de 5 segundos
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess('');
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <DeviceHub color="primary" /> Gestión de Gemelos Digitales
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Configuración y monitoreo de dispositivos IoT en tiempo real
      </Typography>

      {/* Alertas */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Filtro por lugar */}
      <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>Filtrar por lugar</InputLabel>
              <Select
                value={selectedLugar}
                label="Filtrar por lugar"
                onChange={(e) => handleLugarChange(e.target.value)}
              >
                <MenuItem value="">Todos los lugares</MenuItem>
                {lugares.map((lugar) => (
                  <MenuItem key={lugar.id} value={lugar.id}>
                    {lugar.nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={() => loadDigitalTwins(selectedLugar)}
              disabled={isLoading}
            >
              Actualizar
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Lista de gemelos digitales */}
      {isLoading && digitalTwins.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Sección de espacios disponibles para crear gemelos */}
          {espacios.length > 0 && (
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                🏢 Espacios disponibles
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Espacios que pueden tener gemelos digitales configurados
              </Typography>
              
              <Grid container spacing={1}>
                {espacios
                  .filter(espacio => selectedLugar === '' || espacio.lugarId === selectedLugar)
                  .filter(espacio => !digitalTwins.some(twin => twin.espacioId === espacio.id))
                  .slice(0, 10) // Mostrar máximo 10 para no sobrecargar la UI
                  .map((espacio) => {
                    const lugar = espacio.lugar || lugares.find(l => l.id === espacio.lugarId);
                    return (
                      <Grid item xs={12} sm={6} md={4} key={espacio.id}>
                        <Box sx={{ 
                          p: 2, 
                          border: '1px dashed', 
                          borderColor: 'grey.300', 
                          borderRadius: 1,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {lugar?.nombre || 'Lugar desconocido'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {espacio.nombre}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => createDigitalTwin(espacio.id, {
                              samplingIntervalSec: 30,
                              co2AlertThreshold: 1000
                            })}
                            disabled={isLoading}
                          >
                            Crear Gemelo
                          </Button>
                        </Box>
                      </Grid>
                    );
                  })}
              </Grid>
              
              {espacios.filter(espacio => selectedLugar === '' || espacio.lugarId === selectedLugar).length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  No hay espacios disponibles para el lugar seleccionado
                </Typography>
              )}
            </Paper>
          )}

          {/* Lista de gemelos digitales existentes */}
          {digitalTwins.length === 0 ? (
            <Box sx={{ 
              textAlign: 'center', 
              py: 4,
              backgroundColor: 'grey.50',
              borderRadius: 2,
              border: '2px dashed',
              borderColor: 'grey.300'
            }}>
              <Typography variant="h6" color="text.secondary">
                No hay gemelos digitales configurados
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Crea gemelos digitales para los espacios usando los botones de arriba
              </Typography>
            </Box>
          ) : (
        <Grid container spacing={2}>
          {digitalTwins.map((twin) => (
            <Grid item xs={12} lg={6} key={twin.espacioId}>
              <Card variant="outlined">
                <CardContent>
                  {/* Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box>
                      <Typography variant="h6">
                        {twin.lugar?.nombre || 'Lugar desconocido'} - {twin.espacio?.nombre || twin.espacioNombre || 'Espacio desconocido'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Espacio ID: {twin.espacioId}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Nombre: {twin.espacio?.nombre || twin.espacioNombre || 'Sin nombre'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Chip 
                        icon={twin.status === 'online' ? <CheckCircle /> : <ErrorIcon />}
                        label={twin.status === 'online' ? 'Online' : 'Offline'} 
                        color={twin.status === 'online' ? 'success' : 'error'} 
                        size="small"
                      />
                      {twin.isDivergent && (
                        <Chip 
                          icon={<Warning />}
                          label="Divergencia" 
                          color="warning" 
                          size="small"
                        />
                      )}
                    </Box>
                  </Box>

                  {editingTwin === twin.espacioId ? (
                    /* Modo edición */
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                        Configurar dispositivo
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            label="Intervalo de muestreo (seg)"
                            type="number"
                            value={configForm.samplingIntervalSec}
                            onChange={(e) => setConfigForm(prev => ({
                              ...prev,
                              samplingIntervalSec: parseInt(e.target.value) || 30
                            }))}
                            inputProps={{ min: 10, max: 3600 }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            label="Umbral CO2 (ppm)"
                            type="number"
                            value={configForm.co2AlertThreshold}
                            onChange={(e) => setConfigForm(prev => ({
                              ...prev,
                              co2AlertThreshold: parseInt(e.target.value) || 1000
                            }))}
                            inputProps={{ min: 400, max: 5000 }}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              variant="contained"
                              onClick={() => handleSaveConfig(twin.espacioId)}
                              disabled={isLoading}
                            >
                              Guardar
                            </Button>
                            <Button
                              variant="outlined"
                              onClick={handleCancelEdit}
                            >
                              Cancelar
                            </Button>
                          </Box>
                        </Grid>
                      </Grid>
                    </Box>
                  ) : (
                    /* Modo visualización */
                    <Box>
                      {/* Estado de configuración */}
                      <Grid container spacing={2} sx={{ mb: 2 }}>
                        <Grid item xs={12}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                            Configuración actual
                          </Typography>
                          <Typography variant="body2">
                            Intervalo: {twin.samplingIntervalSec}s
                          </Typography>
                          <Typography variant="body2">
                            CO2 Umbral: {twin.co2AlertThreshold} ppm
                          </Typography>
                          <Typography variant="body2">
                            Estado: {twin.status}
                          </Typography>
                          {twin.isDivergent && (
                            <Typography variant="body2" color="warning.main">
                              ⚠️ Configuración divergente detectada
                            </Typography>
                          )}
                        </Grid>
                      </Grid>

                      <Divider sx={{ my: 2 }} />

                      {/* Información de salud */}
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                          Estado del dispositivo
                        </Typography>
                        <Typography variant="body2">
                          Estado de conexión: {twin.status}
                        </Typography>
                        <Typography variant="body2">
                          ID del espacio: {twin.espacioId}
                        </Typography>
                      </Box>

                      {/* Acciones */}
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button
                          variant="outlined"
                          startIcon={<Settings />}
                          onClick={() => handleEditConfig(twin)}
                          size="small"
                        >
                          Configurar
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<Sync />}
                          onClick={() => forceSyncTwin(twin.espacioId)}
                          disabled={isLoading}
                          size="small"
                        >
                          Sincronizar
                        </Button>
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
          )}
        </>
      )}
    </Box>
  );
}