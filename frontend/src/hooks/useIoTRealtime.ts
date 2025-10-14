import { useState, useEffect, useCallback } from 'react';
import { webSocketService } from '../services/webSocketService';
import type { TelemetryData } from '../services/webSocketService';

interface UseIoTRealtimeProps {
  lugarId?: string;
  espacioId?: string;
}

export function useIoTRealtime({ lugarId, espacioId }: UseIoTRealtimeProps) {
  const [isConnected, setIsConnected] = useState(webSocketService.isConnected());
  const [telemetryData, setTelemetryData] = useState<TelemetryData | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const handleTelemetry = useCallback((data: TelemetryData) => {
    // Filtrar por lugarId y espacioId si se especifican
    if (lugarId && data.lugarId !== lugarId) return;
    if (espacioId && data.espacioId !== espacioId) return;

    setTelemetryData(data);
    setLastUpdate(new Date());
  }, [lugarId, espacioId]);

  useEffect(() => {
    const id = `useIoTRealtime-${lugarId || 'all'}-${espacioId || 'all'}`;
    
    // Registrar listener
    webSocketService.onTelemetry(id, handleTelemetry);

    // Suscribirse a los datos
    webSocketService.subscribeTelemetry(lugarId, espacioId);

    // Manejar estado de conexión
    const checkConnection = () => setIsConnected(webSocketService.isConnected());
    const connectionInterval = setInterval(checkConnection, 1000);

    // Limpieza al desmontar
    return () => {
      webSocketService.offTelemetry(id);
      clearInterval(connectionInterval);
    };
  }, [lugarId, espacioId, handleTelemetry]);

  return { isConnected, telemetryData, lastUpdate };
}
