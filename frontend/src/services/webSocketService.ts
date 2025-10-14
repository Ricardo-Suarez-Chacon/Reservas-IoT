import { io, Socket } from 'socket.io-client';

export interface TelemetryData {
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

export interface AlertData {
  id: string;
  espacioId: string;
  lugarId: string;
  kind: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  timestamp: string;
}

class WebSocketService {
  private socket: Socket | null = null;
  private telemetryListeners = new Map<string, (data: TelemetryData) => void>();
  private alertListeners = new Map<string, (data: AlertData) => void>();

  constructor() {
    this.connect();
  }

  private connect() {
    if (this.socket?.connected) return;

    console.log('🔗 Conectando al Backend WebSocket Gateway...');
    
    this.socket = io('http://localhost:3000/iot-realtime', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      forceNew: true,
      timeout: 5000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });
    
    this.setupEvents();
  }

  private setupEvents() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Conectado al backend IoT Gateway');
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('❌ Desconectado del backend:', reason);
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('❌ Error de conexión WebSocket:', error);
    });

    // Escuchar datos IoT (el backend usa 'iot_data' como evento principal)
    this.socket.on('iot_data', (data: any) => {
      console.log('📊 Datos IoT recibidos:', data);
      
      if (data.type === 'telemetry_update') {
        // Convertir formato del backend al formato esperado por el frontend
        const telemetryData: TelemetryData = {
          espacioId: data.espacioId,
          lugarId: data.lugarId,
          timestamp: data.timestamp,
          latest: {
            temperature: data.data.temp_c?.toString() || '0',
            humidity: data.data.humidity_pct?.toString() || '0',
            co2: data.data.co2_ppm || 0,
            occupancy: data.data.occupancy || 0,
            power: data.data.power_w || 0
          },
          aggregated: {
            avgTemperature5min: data.data.temp_c?.toString() || '0',
            avgCo25min: data.data.co2_ppm || 0,
            maxOccupancy5min: data.data.occupancy || 0
          }
        };
        
        this.telemetryListeners.forEach(listener => {
          try {
            listener(telemetryData);
          } catch (error) {
            console.error('Error en listener de telemetría:', error);
          }
        });
      }
    });

    // Escuchar alertas
    this.socket.on('alert_data', (data: AlertData) => {
      console.log('🚨 Alerta recibida:', data);
      this.alertListeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error('Error en listener de alertas:', error);
        }
      });
    });
  }

  subscribeTelemetry(lugarId?: string, espacioId?: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('subscribe_telemetry', { lugarId, espacioId });
    }
  }

  subscribeAlerts(lugarId?: string, espacioId?: string): void {
    if (this.socket) {
      this.socket.emit('subscribe_alerts', { lugarId, espacioId });
    }
  }

  onTelemetry(id: string, callback: (data: TelemetryData) => void): void {
    this.telemetryListeners.set(id, callback);
  }

  offTelemetry(id: string): void {
    this.telemetryListeners.delete(id);
  }

  onAlert(id: string, callback: (data: AlertData) => void): void {
    this.alertListeners.set(id, callback);
  }

  offAlert(id: string): void {
    this.alertListeners.delete(id);
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const webSocketService = new WebSocketService();