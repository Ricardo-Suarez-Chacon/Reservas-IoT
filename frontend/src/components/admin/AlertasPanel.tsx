import { 
  Typography, 
  Paper, 
  Box, 
  Card,
  CardContent,
  Chip,
  Grid,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Divider,
  // TextField,  // Desactivado temporalmente
  // MenuItem,   // Desactivado temporalmente
  Stack,
  Button
} from '@mui/material';
import { 
  Warning,
  Air,
  People,
  Schedule,
  LocationOn,
  // FilterList  // Desactivado temporalmente
} from '@mui/icons-material';
import { useState, useEffect } from 'react';

interface AlertData {
  id: string;
  espacioId: string;
  espacioNombre: string;
  lugarId: string;
  lugarNombre: string;
  kind: 'CO2' | 'OCCUPANCY_MAX' | 'OCCUPANCY_UNEXPECTED';
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  startedAt: string;
  resolvedAt?: string | null;
  duration?: string | null;
  metadata: {
    currentValue?: number;
    threshold?: number;
    unit?: string;
    value?: number;
    deviation?: number;
    alertType?: string;
    timestamp?: string;
  };
}

interface LugarAlertas {
  lugarId: string;
  lugarNombre: string;
  alertasActivas: AlertData[];
  totalAlertas: number;
  criticidad: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

export default function AlertasPanel() {
  const [lugaresConAlertas, setLugaresConAlertas] = useState<LugarAlertas[]>([]);
  // Filtros desactivados temporalmente
  // const [filtroTipo, setFiltroTipo] = useState<string>('all');
  // const [filtroSeveridad, setFiltroSeveridad] = useState<string>('all');
  // const [filtroEstado, setFiltroEstado] = useState<string>('active');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargar alertas
  const loadAlertas = async () => {
    setIsLoading(true);
    try {
      // Usar la API real del backend - filtros desactivados temporalmente
      const response = await fetch(`http://localhost:3000/iot/alerts?status=active&limit=50`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (response.ok) {
        const apiResponse = await response.json();
        console.log('✅ Alertas cargadas desde API backend:', apiResponse.data?.length || 0, 'alertas');
        processLugaresConAlertas(apiResponse.data || []);
        setError('');
      } else {
        console.error(`HTTP ${response.status}`);
        throw new window.Error(`HTTP ${response.status}`);
      }
    } catch (err) {
      console.error('Error loading alerts:', err);
      setError('Error al cargar alertas desde el backend.');
      // No mostrar datos fallback, solo el error
      setLugaresConAlertas([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Función para transformar la data de la API al formato del componente
  const transformApiAlert = (apiAlert: any): AlertData => {
    return {
      id: apiAlert.id,
      espacioId: apiAlert.espacioId,
      espacioNombre: apiAlert.espacioNombre || 'Espacio desconocido',
      lugarId: apiAlert.lugarId,
      lugarNombre: apiAlert.lugarNombre || 'Lugar desconocido',
      kind: apiAlert.kind,
      severity: apiAlert.severity,
      isActive: apiAlert.isActive,
      startedAt: apiAlert.startedAt,
      resolvedAt: apiAlert.resolvedAt,
      metadata: apiAlert.metadata || {}
    };
  };

  const processLugaresConAlertas = (alertasRaw: any[]) => {
    // Transformar alertas de API al formato del componente
    const alertas = alertasRaw.map(transformApiAlert);
    
    const lugaresMap = new Map<string, LugarAlertas>();

    alertas.forEach(alerta => {
      if (!lugaresMap.has(alerta.lugarId)) {
        lugaresMap.set(alerta.lugarId, {
          lugarId: alerta.lugarId,
          lugarNombre: alerta.lugarNombre,
          alertasActivas: [],
          totalAlertas: 0,
          criticidad: 'none'
        });
      }

      const lugar = lugaresMap.get(alerta.lugarId)!;
      lugar.totalAlertas++;
      
      if (alerta.isActive) {
        lugar.alertasActivas.push(alerta);
        
        // Actualizar criticidad máxima
        const severityOrder = { none: 0, low: 1, medium: 2, high: 3, critical: 4 };
        if (severityOrder[alerta.severity] > severityOrder[lugar.criticidad]) {
          lugar.criticidad = alerta.severity;
        }
      }
    });

    // Ordenar por criticidad (más críticos primero)
    const lugaresArray = Array.from(lugaresMap.values()).sort((a, b) => {
      const severityOrder = { none: 0, low: 1, medium: 2, high: 3, critical: 4 };
      return severityOrder[b.criticidad] - severityOrder[a.criticidad];
    });

    setLugaresConAlertas(lugaresArray);
  };

  // Función para resolver una alerta
  const resolverAlerta = async (alertaId: string) => {
    try {
      const response = await fetch(`http://localhost:3000/iot/alerts/${alertaId}/resolve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      });

      if (response.ok) {
        console.log('Alerta resuelta exitosamente');
        // Recargar alertas para actualizar el estado
        loadAlertas();
      } else {
        console.error(`Error al resolver alerta: HTTP ${response.status}`);
      }
    } catch (err) {
      console.error('Error al resolver alerta:', err);
    }
  };

  useEffect(() => {
    loadAlertas();
    // Recargar cada 30 segundos solo si está montado el componente
    const interval = setInterval(() => {
      loadAlertas();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []); // Sin dependencias mientras filtros están desactivados

  // useEffect separado para filtros locales - desactivado temporalmente
  // useEffect(() => {
  //   // Los filtros de tipo y severidad se aplicarán localmente en processLugaresConAlertas
  //   if (lugaresConAlertas.length > 0) {
  //     // Re-procesar los datos con los nuevos filtros si es necesario
  //     // Por ahora solo el filtro de estado afecta la llamada a la API
  //   }
  // }, [filtroTipo, filtroSeveridad]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getKindIcon = (kind: string) => {
    switch (kind) {
      case 'CO2_HIGH': return <Air />;
      case 'OCCUPANCY_MAX': return <People />;
      case 'OCCUPANCY_UNEXPECTED': return <Schedule />;
      default: return <Warning />;
    }
  };

  const getKindLabel = (kind: string) => {
    switch (kind) {
      case 'CO2_HIGH': return 'CO2 Alto';
      case 'OCCUPANCY_MAX': return 'Ocupación Máxima';
      case 'OCCUPANCY_UNEXPECTED': return 'Ocupación Inesperada';
      default: return kind;
    }
  };

  const formatDuration = (startedAt: string) => {
    const start = new Date(startedAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - start.getTime()) / (1000 * 60));
    
    if (diffMinutes < 60) {
      return `${diffMinutes} min`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      return `${hours}h ${minutes}m`;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
        🚨 Panel de Alertas IoT
      </Typography>

      

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filtros - Desactivados temporalmente */}
      {/* <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterList /> Filtros
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              label="Estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              size="small"
            >
              <MenuItem value="all">Todas</MenuItem>
              <MenuItem value="active">Activas</MenuItem>
              <MenuItem value="resolved">Resueltas</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              label="Tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              size="small"
            >
              <MenuItem value="all">Todos</MenuItem>
              <MenuItem value="CO2_HIGH">CO2 Alto</MenuItem>
              <MenuItem value="OCCUPANCY_MAX">Ocupación Máxima</MenuItem>
              <MenuItem value="OCCUPANCY_UNEXPECTED">Ocupación Inesperada</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              label="Severidad"
              value={filtroSeveridad}
              onChange={(e) => setFiltroSeveridad(e.target.value)}
              size="small"
            >
              <MenuItem value="all">Todas</MenuItem>
              <MenuItem value="critical">Crítica</MenuItem>
              <MenuItem value="high">Alta</MenuItem>
              <MenuItem value="medium">Media</MenuItem>
              <MenuItem value="low">Baja</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper> */}

      {/* Vista Jerárquica por Lugares */}
      <Grid container spacing={3}>
        {lugaresConAlertas.map(lugar => (
          <Grid item xs={12} key={lugar.lugarId}>
            <Card variant="outlined" sx={{ 
              border: lugar.alertasActivas.length > 0 ? `2px solid` : '1px solid',
              borderColor: lugar.alertasActivas.length > 0 ? 
                (lugar.criticidad === 'critical' ? 'error.main' : 
                 lugar.criticidad === 'high' ? 'warning.main' : 
                 lugar.criticidad === 'medium' ? 'info.main' : 'success.main') : 'grey.300'
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LocationOn />
                    {lugar.lugarNombre}
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip 
                      label={`${lugar.alertasActivas.length} activas`}
                      color={lugar.alertasActivas.length > 0 ? getSeverityColor(lugar.criticidad) as any : 'default'}
                      size="small"
                    />
                    <Chip 
                      label={`${lugar.totalAlertas} total`}
                      variant="outlined"
                      size="small"
                    />
                  </Stack>
                </Box>

                {lugar.alertasActivas.length > 0 ? (
                  <List dense>
                    {lugar.alertasActivas.map((alerta, index) => (
                      <Box key={alerta.id}>
                        <ListItem sx={{ px: 0 }}>
                          <ListItemIcon>
                            {getKindIcon(alerta.kind)}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                <Typography variant="subtitle2" component="span">
                                  {alerta.espacioNombre}
                                </Typography>
                                <Chip 
                                  label={getKindLabel(alerta.kind)}
                                  size="small"
                                  variant="outlined"
                                />
                                <Chip 
                                  label={alerta.severity.toUpperCase()}
                                  color={getSeverityColor(alerta.severity) as any}
                                  size="small"
                                />
                                <Chip 
                                  label={formatDuration(alerta.startedAt)}
                                  size="small"
                                  variant="outlined"
                                />
                              </Box>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" color="text.secondary" component="div">
                                  {alerta.kind === 'CO2' ? 'Nivel de CO2 excede el umbral' : 
                                   alerta.kind === 'OCCUPANCY_MAX' ? 'Capacidad máxima excedida' :
                                   alerta.kind === 'OCCUPANCY_UNEXPECTED' ? 'Ocupación fuera del horario laboral' :
                                   'Alerta del sistema IoT'}
                                </Typography>
                                {alerta.metadata.currentValue && alerta.metadata.threshold && (
                                  <Typography variant="caption" color="text.secondary" component="div">
                                    Valor actual: {alerta.metadata.currentValue} | Umbral: {alerta.metadata.threshold}
                                    {alerta.metadata.unit && ` ${alerta.metadata.unit}`}
                                  </Typography>
                                )}
                              </Box>
                            }
                          />
                          <ListItemSecondaryAction>
                            <Button 
                              size="small" 
                              variant="outlined" 
                              color="success"
                              onClick={() => resolverAlerta(alerta.id)}
                              sx={{ minWidth: 'auto', px: 2 }}
                            >
                              Resolver
                            </Button>
                          </ListItemSecondaryAction>
                        </ListItem>
                        {index < lugar.alertasActivas.length - 1 && <Divider />}
                      </Box>
                    ))}
                  </List>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    Sin alertas activas
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {lugaresConAlertas.length === 0 && !isLoading && (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            ✅ No hay alertas que mostrar
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Todos los espacios están funcionando normalmente
          </Typography>
        </Paper>
      )}
    </Box>
  );
}