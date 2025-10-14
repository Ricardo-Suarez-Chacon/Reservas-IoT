import { memo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import { 
  People as PeopleIcon, 
  AttachMoney as MoneyIcon,
  Event as EventIcon
} from '@mui/icons-material';
import type { Espacio } from '../../types';

interface EspacioReservaCardProps {
  espacio: Espacio;
  onReservar: (espacio: Espacio) => void;
  isLoading?: boolean;
}

function EspacioReservaCard({ 
  espacio, 
  onReservar,
  isLoading = false 
}: EspacioReservaCardProps) {

  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'reunion':
        return <PeopleIcon fontSize="small" />;
      case 'trabajo_compartido':
        return <EventIcon fontSize="small" />;
      default:
        return <EventIcon fontSize="small" />;
    }
  };

  const getTypeName = (type?: string) => {
    switch (type) {
      case 'reunion':
        return 'Sala de Reunión';
      case 'trabajo_compartido':
        return 'Coworking';
      default:
        return 'Espacio';
    }
  };

  const getTypeColor = (type?: string) => {
    switch (type) {
      case 'reunion':
        return 'primary';
      case 'trabajo_compartido':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const isDisponible = espacio.disponible !== false;

  return (
    <Card 
      variant="outlined" 
      sx={{ 
        ml: 3, 
        mb: 1,
        width: '100%',
        borderLeft: '4px solid',
        borderLeftColor: isDisponible ? 'success.main' : 'warning.main',
        backgroundColor: '#f8f9fa', // Gris suave para distinguir de lugares
        '&:hover': {
          backgroundColor: '#f1f3f4'
        },
        opacity: isDisponible ? 1 : 0.7
      }}
    >
      <CardContent sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              {getTypeIcon(espacio.tipo)}
              <Typography variant="h6" component="h4" sx={{ fontWeight: 600 }}>
                {espacio.nombre}
              </Typography>
              <Chip 
                label={getTypeName(espacio.tipo)}
                size="small" 
                color={getTypeColor(espacio.tipo) as any}
                variant="outlined"
              />
            </Box>

            {espacio.descripcion && (
              <Typography variant="body2" color="text.secondary" paragraph>
                {espacio.descripcion}
              </Typography>
            )}

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <PeopleIcon fontSize="small" color="action" />
                <Typography variant="body2">
                  Capacidad: {espacio.capacidad} personas
                </Typography>
              </Box>

              {espacio.precio_por_hora && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <MoneyIcon fontSize="small" color="action" />
                  <Typography variant="body2">
                    ${espacio.precio_por_hora}/hora
                  </Typography>
                </Box>
              )}

              {espacio.referencia && (
                <Typography variant="body2" color="text.secondary">
                  Ref: {espacio.referencia}
                </Typography>
              )}

              <Chip 
                label={isDisponible ? "Disponible" : "No Disponible"}
                size="small"
                color={isDisponible ? "success" : "warning"}
                variant="filled"
              />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
            <Button
              variant="contained"
              size="small"
              onClick={() => onReservar(espacio)}
              disabled={!isDisponible || isLoading}
              startIcon={<EventIcon />}
            >
              Reservar
            </Button>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}

// Exportar componente memoizado para evitar re-renders innecesarios
export default memo(EspacioReservaCard);