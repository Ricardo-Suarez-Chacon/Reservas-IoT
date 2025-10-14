import { Card, CardContent, Typography, Box, Chip } from '@mui/material';
import { ThermostatAuto, Air, Co2, People, ElectricBolt } from '@mui/icons-material';

interface TelemetryData {
  espacioId: string;
  lugarId: string;
  timestamp: string;
  latest: {
    temperature: string;
    humidity: string;
    co2: number;
    occupancy: number;
    power: number;
  };
  aggregated?: {
    avgTemperature5min?: string;
    avgCo25min?: number;
    maxOccupancy5min?: number;
  };
}

interface TelemetryCardProps {
  data: TelemetryData;
  isConnected: boolean;
  lastUpdate?: Date;
}

export function TelemetryCard({ data, isConnected, lastUpdate }: TelemetryCardProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString();
  };

  const getStatusColor = (isConnected: boolean) => {
    return isConnected ? 'success' : 'error';
  };

  const getCo2Status = (co2: number) => {
    if (co2 < 400) return { color: 'success', label: 'Excelente' };
    if (co2 < 800) return { color: 'warning', label: 'Bueno' };
    if (co2 < 1000) return { color: 'error', label: 'Alto' };
    return { color: 'error', label: 'Crítico' };
  };

  const co2Status = getCo2Status(data.latest.co2);

  return (
    <Card sx={{ minWidth: 300, m: 1 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" component="h2">
            Espacio {data.espacioId.slice(-8)}
          </Typography>
          <Chip 
            label={isConnected ? 'Conectado' : 'Desconectado'} 
            color={getStatusColor(isConnected)}
            size="small"
          />
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ThermostatAuto color="primary" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Temperatura
              </Typography>
              <Typography variant="h6">
                {data.latest.temperature}°C
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Air color="info" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Humedad
              </Typography>
              <Typography variant="h6">
                {data.latest.humidity}%
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Co2 color={co2Status.color as any} />
            <Box>
              <Typography variant="body2" color="text.secondary">
                CO2 - {co2Status.label}
              </Typography>
              <Typography variant="h6">
                {data.latest.co2} ppm
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <People color="secondary" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Ocupación
              </Typography>
              <Typography variant="h6">
                {data.latest.occupancy} personas
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ElectricBolt color="warning" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Energía
              </Typography>
              <Typography variant="h6">
                {data.latest.power}W
              </Typography>
            </Box>
          </Box>
        </Box>

        {lastUpdate && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Última actualización: {formatTime(lastUpdate)}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}