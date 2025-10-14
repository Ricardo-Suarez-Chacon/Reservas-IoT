import { io } from "socket.io-client";

const socket = io("http://localhost:3000/iot-realtime", {
  transports: ["websocket"],
});

socket.on("connect", () => {
  console.log("Conectado al WebSocket!");

  socket.emit("subscribe_telemetry", {
    lugarId: "74f5a6e9-eeb9-4f83-861b-0b95b1685838",
    espacioId: "bcdad099-4293-414b-86b8-60b09c105884"
  });
});

socket.on("subscription_confirmed", (data) => {
  console.log("Suscripción confirmada:", data);
});

socket.on("telemetry_data", (data) => {
  console.log("Datos de telemetría recibidos:", data);
});

socket.on("disconnect", () => {
  console.log("Desconectado del WebSocket");
});
