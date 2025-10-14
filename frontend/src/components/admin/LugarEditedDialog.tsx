import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  LocationOn as LocationIcon
} from '@mui/icons-material';
import type { Lugar } from '../../types';

interface LugarEditedDialogProps {
  open: boolean;
  onClose: () => void;
  lugar: Lugar | null;
}

export default function LugarEditedDialog({ 
  open, 
  onClose, 
  lugar 
}: LugarEditedDialogProps) {
  if (!lugar) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <CheckIcon color="success" fontSize="large" />
          <Typography variant="h6" component="span">
            ¡Lugar actualizado exitosamente!
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="body1" color="text.secondary" textAlign="center">
            Los datos del lugar han sido actualizados correctamente:
          </Typography>

          <Divider />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                Nombre:
              </Typography>
              <Typography variant="body1">
                {lugar.nombre}
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                Ubicación:
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <LocationIcon fontSize="small" color="action" />
                <Typography variant="body1">
                  {lugar.ciudad}, {lugar.pais}
                </Typography>
              </Box>
            </Box>

            {lugar.sucursalId && (
              <Box>
                <Typography variant="subtitle2" color="primary" gutterBottom>
                  Sucursal ID:
                </Typography>
                <Chip 
                  label={lugar.sucursalId} 
                  size="small" 
                  variant="outlined" 
                />
              </Box>
            )}

            {lugar.tipoEdificacion && (
              <Box>
                <Typography variant="subtitle2" color="primary" gutterBottom>
                  Tipo de Edificación:
                </Typography>
                <Chip 
                  label={lugar.tipoEdificacion} 
                  size="small" 
                  color="primary"
                  variant="outlined" 
                />
              </Box>
            )}

            {lugar.ubicacion && (lugar.ubicacion.lat || lugar.ubicacion.lon) && (
              <Box>
                <Typography variant="subtitle2" color="primary" gutterBottom>
                  Coordenadas:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Latitud: {lugar.ubicacion.lat?.toFixed(6) || 'N/A'} | 
                  Longitud: {lugar.ubicacion.lon?.toFixed(6) || 'N/A'}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
        <Button 
          onClick={onClose}
          variant="contained"
          color="primary"
          size="large"
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}