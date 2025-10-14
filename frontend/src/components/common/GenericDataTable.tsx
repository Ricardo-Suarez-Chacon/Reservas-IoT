// Componente genérico reutilizable para tablas de datos con CRUD
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  IconButton,
  Alert,
  CircularProgress,
  Fab,
  Pagination,
  Tooltip
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';

export interface Column<T> {
  key: keyof T;
  label: string;
  render?: (value: any, item: T) => React.ReactNode;
  sortable?: boolean;
}

interface GenericDataTableProps<T extends { id: string }> {
  title: string;
  data: T[];
  columns: Column<T>[];
  isLoading: boolean;
  error?: string | null;
  
  // CRUD operations
  onAdd?: () => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  
  // Paginación
  pagination?: {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
  
  // Filtros
  filters?: React.ReactNode;
  
  // Personalización
  cardRenderer?: (item: T) => React.ReactNode;
  emptyMessage?: string;
  addButtonText?: string;
}

export default function GenericDataTable<T extends { id: string }>({
  title,
  data,
  columns,
  isLoading,
  error,
  onAdd,
  onEdit,
  onDelete,
  pagination,
  filters,
  cardRenderer,
  emptyMessage = "No hay datos disponibles",
  addButtonText = "Agregar nuevo"
}: GenericDataTableProps<T>) {
  
  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  const defaultCardRenderer = (item: T) => (
    <Card key={item.id} sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ flex: 1 }}>
            {columns.map((column) => (
              <Box key={String(column.key)} sx={{ mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {column.label}:
                </Typography>
                <Typography variant="body1">
                  {column.render 
                    ? column.render(item[column.key], item)
                    : String(item[column.key] || '')
                  }
                </Typography>
              </Box>
            ))}
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            {onEdit && (
              <Tooltip title="Editar">
                <IconButton onClick={() => onEdit(item)} color="primary">
                  <EditIcon />
                </IconButton>
              </Tooltip>
            )}
            {onDelete && (
              <Tooltip title="Eliminar">
                <IconButton onClick={() => onDelete(item)} color="error">
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        {onAdd && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAdd}
            disabled={isLoading}
          >
            {addButtonText}
          </Button>
        )}
      </Box>

      {filters && (
        <Box sx={{ mb: 3 }}>
          {filters}
        </Box>
      )}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : data.length === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          {emptyMessage}
        </Alert>
      ) : (
        <Box>
          {data.map((item) => 
            cardRenderer ? cardRenderer(item) : defaultCardRenderer(item)
          )}
        </Box>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={pagination.totalPages}
            page={pagination.currentPage}
            onChange={(_, page) => pagination.onPageChange(page)}
            color="primary"
            size="large"
          />
        </Box>
      )}

      {onAdd && (
        <Tooltip title={addButtonText}>
          <Fab
            color="primary"
            aria-label="add"
            sx={{ position: 'fixed', bottom: 16, right: 16 }}
            onClick={onAdd}
          >
            <AddIcon />
          </Fab>
        </Tooltip>
      )}
    </Box>
  );
}