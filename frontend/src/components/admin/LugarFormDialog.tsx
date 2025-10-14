import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Typography,
  Divider,
  Autocomplete
} from '@mui/material';
import type { Lugar, CreateLugarRequest } from '../../types';
import { TIPOS_EDIFICACION } from '../../types';
import { getCountryNames, getCitiesByCountry } from '../../data/locations';

interface LugarFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateLugarRequest) => Promise<Lugar | null>;
  lugar?: Lugar; // Para edición
  isLoading?: boolean;
}

export default function LugarFormDialog({ 
  open, 
  onClose, 
  onSubmit, 
  lugar, 
  isLoading = false 
}: LugarFormDialogProps) {
  const [formData, setFormData] = useState<CreateLugarRequest>({
    nombre: '',
    sucursalId: '',
    pais: '',
    ciudad: '',
    tipoEdificacion: '',
    ubicacion: {
      lat: 0,
      lon: 0
    }
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Listas para Autocomplete
  const countryOptions = getCountryNames();
  const [cityOptions, setCityOptions] = useState<string[]>([]);

  // Actualizar ciudades cuando cambie el país
  useEffect(() => {
    if (formData.pais) {
      const cities = getCitiesByCountry(formData.pais);
      setCityOptions(cities);
    } else {
      setCityOptions([]);
    }
  }, [formData.pais]);

  // Cargar datos del lugar para edición
  useEffect(() => {
    if (lugar) {
      const newFormData = {
        nombre: lugar.nombre,
        sucursalId: lugar.sucursalId || '',
        pais: lugar.pais,
        ciudad: lugar.ciudad,
        tipoEdificacion: lugar.tipoEdificacion || '',
        ubicacion: lugar.ubicacion ? {
          lat: lugar.ubicacion.lat || lugar.ubicacion.latitud || 0,
          lon: lugar.ubicacion.lon || lugar.ubicacion.longitud || 0
        } : {
          lat: 0,
          lon: 0
        }
      };
      setFormData(newFormData);
      
      // Actualizar ciudades disponibles para el país del lugar
      if (newFormData.pais) {
        const cities = getCitiesByCountry(newFormData.pais);
        setCityOptions(cities);
      }
    } else {
      setFormData({
        nombre: '',
        sucursalId: '',
        pais: '',
        ciudad: '',
        tipoEdificacion: '',
        ubicacion: {
          lat: 0,
          lon: 0
        }
      });
      setCityOptions([]);
    }
    setErrors({});
  }, [lugar, open]);

  const handleChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    
    if (field.startsWith('ubicacion.')) {
      const ubicacionField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        ubicacion: {
          ...prev.ubicacion!,
          [ubicacionField]: ubicacionField === 'lat' || ubicacionField === 'lon' ? parseFloat(value) || 0 : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
    
    // Limpiar error del campo
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Campos obligatorios
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio';
    } else if (formData.nombre.length > 100) {
      newErrors.nombre = 'El nombre no puede exceder 100 caracteres';
    }

    if (!formData.pais.trim()) {
      newErrors.pais = 'El país es obligatorio';
    } else if (formData.pais.length > 50) {
      newErrors.pais = 'El país no puede exceder 50 caracteres';
    }

    if (!formData.ciudad.trim()) {
      newErrors.ciudad = 'La ciudad es obligatoria';
    } else if (formData.ciudad.length > 50) {
      newErrors.ciudad = 'La ciudad no puede exceder 50 caracteres';
    }

    // Validaciones de ubicación si se proporcionan
    if (formData.ubicacion?.lat !== undefined && formData.ubicacion.lat !== 0) {
      if (formData.ubicacion.lat < -90 || formData.ubicacion.lat > 90) {
        newErrors['ubicacion.lat'] = 'La latitud debe estar entre -90° y 90°';
      }
    }

    if (formData.ubicacion?.lon !== undefined && formData.ubicacion.lon !== 0) {
      if (formData.ubicacion.lon < -180 || formData.ubicacion.lon > 180) {
        newErrors['ubicacion.lon'] = 'La longitud debe estar entre -180° y 180°';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!validateForm()) return;

    // Limpiar datos antes de enviar
    const cleanData: CreateLugarRequest = {
      nombre: formData.nombre.trim(),
      pais: formData.pais.trim(),
      ciudad: formData.ciudad.trim()
    };

    // Agregar campos opcionales solo si tienen valor
    if (formData.sucursalId?.trim()) {
      cleanData.sucursalId = formData.sucursalId.trim();
    }

    if (formData.tipoEdificacion?.trim()) {
      cleanData.tipoEdificacion = formData.tipoEdificacion.trim();
    }

    // Para creación, agregar coordenadas directamente (requerido por backend)
    // Para edición, no enviar lat/lon ya que el backend los rechaza
    if (!lugar && formData.ubicacion && (
      formData.ubicacion.lat !== 0 ||
      formData.ubicacion.lon !== 0
    )) {
      cleanData.lat = formData.ubicacion.lat || 0;
      cleanData.lon = formData.ubicacion.lon || 0;
    }

    const result = await onSubmit(cleanData);
    if (result) {
      onClose();
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit
      }}
    >
      <DialogTitle>
        {lugar ? 'Editar Lugar' : 'Crear Nuevo Lugar'}
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
          {/* Información Básica */}
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Información Básica
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Nombre del Lugar"
                  value={formData.nombre}
                  onChange={handleChange('nombre')}
                  error={!!errors.nombre}
                  helperText={errors.nombre || '1-100 caracteres'}
                  required
                  fullWidth
                  disabled={isLoading}
                  inputProps={{ maxLength: 100 }}
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Sucursal ID"
                  value={formData.sucursalId}
                  onChange={handleChange('sucursalId')}
                  error={!!errors.sucursalId}
                  helperText={errors.sucursalId || 'Ej: COL_BOG_TORRE_01'}
                  fullWidth
                  disabled={isLoading}
                  placeholder="COL_BOG_TORRE_01"
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled={isLoading}>
                  <InputLabel>Tipo de Edificación</InputLabel>
                  <Select
                    value={formData.tipoEdificacion || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, tipoEdificacion: e.target.value }))}
                    label="Tipo de Edificación"
                  >
                    <MenuItem value="">
                      <em>Seleccionar...</em>
                    </MenuItem>
                    {TIPOS_EDIFICACION.map((tipo) => (
                      <MenuItem key={tipo} value={tipo}>
                        {tipo}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Ubicación */}
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Ubicación
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  options={countryOptions}
                  value={formData.pais}
                  onChange={(_, newValue) => {
                    setFormData(prev => ({
                      ...prev,
                      pais: newValue || '',
                      ciudad: '' // Limpiar ciudad cuando cambie el país
                    }));
                    // Limpiar error del campo
                    if (errors.pais) {
                      setErrors(prev => ({ ...prev, pais: '' }));
                    }
                  }}
                  freeSolo
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="País"
                      error={!!errors.pais}
                      helperText={errors.pais || 'Selecciona o escribe un país'}
                      required
                      disabled={isLoading}
                      inputProps={{
                        ...params.inputProps,
                        maxLength: 50
                      }}
                    />
                  )}
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <Autocomplete
                  options={cityOptions}
                  value={formData.ciudad}
                  onChange={(_, newValue) => {
                    setFormData(prev => ({
                      ...prev,
                      ciudad: newValue || ''
                    }));
                    // Limpiar error del campo
                    if (errors.ciudad) {
                      setErrors(prev => ({ ...prev, ciudad: '' }));
                    }
                  }}
                  freeSolo
                  disabled={!formData.pais || isLoading}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Ciudad"
                      error={!!errors.ciudad}
                      helperText={errors.ciudad || (formData.pais ? 'Selecciona o escribe una ciudad' : 'Primero selecciona un país')}
                      required
                      disabled={!formData.pais || isLoading}
                      inputProps={{
                        ...params.inputProps,
                        maxLength: 50
                      }}
                    />
                  )}
                />
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Coordenadas GPS */}
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Coordenadas GPS (Opcional)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Latitud"
                  type="number"
                  value={formData.ubicacion?.lat || ''}
                  onChange={handleChange('ubicacion.lat')}
                  error={!!errors['ubicacion.lat']}
                  helperText={errors['ubicacion.lat'] || 'Entre -90° y 90°'}
                  fullWidth
                  disabled={isLoading}
                  inputProps={{ step: 'any', min: -90, max: 90 }}
                  placeholder="4.6097"
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Longitud"
                  type="number"
                  value={formData.ubicacion?.lon || ''}
                  onChange={handleChange('ubicacion.lon')}
                  error={!!errors['ubicacion.lon']}
                  helperText={errors['ubicacion.lon'] || 'Entre -180° y 180°'}
                  fullWidth
                  disabled={isLoading}
                  inputProps={{ step: 'any', min: -180, max: 180 }}
                  placeholder="-74.0817"
                />
              </Grid>
            </Grid>
          </Box>
        </Box>
      </DialogContent>
      
      <DialogActions>
        <Button 
          onClick={handleClose}
          disabled={isLoading}
        >
          Cancelar
        </Button>
        <Button 
          type="submit"
          variant="contained"
          disabled={isLoading}
        >
          {isLoading ? 'Guardando...' : lugar ? 'Actualizar' : 'Crear'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}