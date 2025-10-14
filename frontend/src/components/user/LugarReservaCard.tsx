import { memo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import { ExpandMore as ExpandMoreIcon, ExpandLess as ExpandLessIcon } from '@mui/icons-material';
import type { Lugar } from '../../types';

interface LugarReservaCardProps {
  lugar: Lugar;
  isExpanded: boolean;
  onToggle: (lugarId: string) => void;
  children?: React.ReactNode; // Para los espacios
}

function LugarReservaCard({ 
  lugar, 
  isExpanded,
  onToggle,
  children 
}: LugarReservaCardProps) {

  return (
    <Card sx={{ mb: 2, boxShadow: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" component="h3" sx={{ fontWeight: 600, mb: 0.5 }}>
              {lugar.nombre}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              📍 {lugar.pais}{lugar.ciudad ? `, ${lugar.ciudad}` : ''}
            </Typography>
            {lugar.tipoEdificacion && (
              <Typography variant="body2" color="primary">
                🏢 {lugar.tipoEdificacion}
              </Typography>
            )}
            {lugar.sucursalId && (
              <Typography variant="body2" color="text.secondary">
                🏪 Sucursal: {lugar.sucursalId}
              </Typography>
            )}
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
              Espacios
            </Typography>
            <IconButton
              onClick={() => onToggle(lugar.id)}
              size="small"
            >
              {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
        </Box>

        {isExpanded && (
          <>
            <Divider sx={{ my: 2 }} />
            <Box>
              {children}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// Exportar componente memoizado para evitar re-renders innecesarios
export default memo(LugarReservaCard);