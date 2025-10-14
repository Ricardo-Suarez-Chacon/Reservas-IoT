import { memo } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Box,
  Chip
} from '@mui/material';
import { Clear as ClearIcon } from '@mui/icons-material';

export interface FilterField {
  key: string;
  label: string;
  type: 'select' | 'autocomplete' | 'text';
  options?: string[] | { value: string; label: string }[];
  value: any;
  onChange: (value: any) => void;
  disabled?: boolean;
  placeholder?: string;
}

interface GenericFiltersProps {
  title?: string;
  fields: FilterField[];
  onClear: () => void;
  activeFilters?: { key: string; label: string; value: string }[];
  showActiveFilters?: boolean;
}

function GenericFilters({
  title = "Filtros de Búsqueda",
  fields,
  onClear,
  activeFilters = [],
  showActiveFilters = true
}: GenericFiltersProps) {
  
  const renderField = (field: FilterField) => {
    switch (field.type) {
      case 'select':
        return (
          <FormControl fullWidth disabled={field.disabled}>
            <InputLabel>{field.label}</InputLabel>
            <Select
              value={field.value || ''}
              label={field.label}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <MenuItem value="">
                <em>{field.placeholder || `Todos los ${field.label.toLowerCase()}`}</em>
              </MenuItem>
              {field.options?.map((option) => {
                const value = typeof option === 'string' ? option : option.value;
                const label = typeof option === 'string' ? option : option.label;
                return (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
        );
      
      // Se pueden agregar más tipos de campos aquí
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          {title}
        </Typography>
        
        <Grid container spacing={2} alignItems="center">
          {fields.map((field) => (
            <Grid item xs={12} sm={6} md={3} key={field.key}>
              {renderField(field)}
            </Grid>
          ))}
          
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              startIcon={<ClearIcon />}
              onClick={onClear}
              fullWidth
            >
              Limpiar
            </Button>
          </Grid>
        </Grid>

        {showActiveFilters && activeFilters.length > 0 && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {activeFilters.map((filter, index) => (
              <Chip
                key={`${filter.key}-${index}`}
                label={`${filter.label}: ${filter.value}`}
                onDelete={() => {
                  const field = fields.find(f => f.key === filter.key);
                  if (field) {
                    field.onChange('');
                  }
                }}
                color="primary"
                size="small"
              />
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

// Exportar componente memoizado para evitar re-renders innecesarios
export default memo(GenericFilters);