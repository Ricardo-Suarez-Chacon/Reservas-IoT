// Ejemplo de arquitectura híbrida recomendada

/*
ARQUITECTURA SEGURA PROPUESTA:

1. DATOS PÚBLICOS (Dashboard, telemetría) → MQTT directo
   Dispositivos → MQTT → Frontend (WebSocket)
   - Solo tópicos públicos
   - Sin comandos de control
   - Datos filtrados

2. DATOS PRIVADOS/COMANDOS → HTTP + Backend
   Frontend → HTTP API → Backend → MQTT → Dispositivos
   - Autenticación con tokens
   - Autorización por roles
   - Logs de auditoría

EJEMPLO DE TÓPICOS:

📊 PÚBLICOS (MQTT directo):
- dashboard/spaces/+/telemetry    (solo lectura)
- dashboard/summary               (solo lectura)

🔒 PRIVADOS (HTTP → Backend → MQTT):
- admin/commands/space/+/control  (requiere auth)
- admin/config/+                  (requiere auth)
*/

// Implementación en Frontend:
export const useMqttDashboard = () => {
  // Para datos públicos en tiempo real
  const mqttClient = useMemo(() => 
    mqtt.connect('ws://localhost:9001'), []
  );

  // Para comandos privados
  const sendCommand = async (command) => {
    // Via HTTP API con autenticación
    return await api.post('/iot/commands', command);
  };
};