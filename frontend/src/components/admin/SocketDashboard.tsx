import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Box, Typography, Card, CardContent, Chip, Alert, CircularProgress, Grid, Divider } from '@mui/material';
import { 
	Sensors, 
	Thermostat, 
	WaterDrop, 
	Air, 
	People, 
	ElectricBolt,
	TrendingUp,
	Schedule
} from '@mui/icons-material';

interface SimulatorConnection {
	id: string;
	lugarId: string;
	espacioId: string;
	socket: any;
	status: 'connecting' | 'connected' | 'disconnected';
	telemetry: any;
	lugarNombre?: string;
	espacioNombre?: string;
}

export default function SocketDashboard() {
	const [lugares, setLugares] = useState<any[]>([]);
	const [espacios, setEspacios] = useState<any[]>([]);
	const [simulators, setSimulators] = useState<any[]>([]);
	const [connections, setConnections] = useState<SimulatorConnection[]>([]);
	const [error, setError] = useState('');

	useEffect(() => {
		const fetchLugares = async () => {
			try {
				const res = await fetch('http://localhost:3000/booking/lugares?per_page=100', {
					headers: {
						'Content-Type': 'application/json',
						'x-api-key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
					}
				});
				const data = await res.json();
				setLugares(data.data || data);
			} catch (err) {
				setError('Error cargando lugares');
			}
		};
		const fetchEspacios = async () => {
			try {
				const res = await fetch('http://localhost:3000/booking/espacios?per_page=100', {
					headers: {
						'Content-Type': 'application/json',
						'x-api-key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
					}
				});
				const data = await res.json();
				setEspacios(data.data || data);
			} catch (err) {
				setError('Error cargando espacios');
			}
		};
		const fetchSimulators = async () => {
			try {
				const res = await fetch('http://localhost:3000/simulators', {
					headers: {
						'Content-Type': 'application/json',
						'X-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
					}
				});
				const data = await res.json();
				setSimulators(data.data || []);
			} catch (err) {
				setError('Error cargando simuladores');
			}
		};
		fetchLugares();
		fetchEspacios();
		fetchSimulators();
	}, []);

	// Actualizar nombres cuando cambien lugares o espacios
	useEffect(() => {
		setConnections(prev => 
			prev.map(conn => ({
				...conn,
				lugarNombre: lugares.find(l => l.id === conn.lugarId)?.nombre || conn.lugarId,
				espacioNombre: espacios.find(e => e.id === conn.espacioId)?.nombre || conn.espacioId
			}))
		);
	}, [lugares, espacios]);

	// Crear conexiones para simuladores activos
	useEffect(() => {
		const runningSimulators = simulators.filter((sim: any) => sim.status === 'running');
		
		// Desconectar conexiones que ya no tienen simuladores activos
		setConnections(prev => {
			const newConnections = prev.filter(conn => 
				runningSimulators.some((sim: any) => sim.lugarId === conn.lugarId && sim.espacioId === conn.espacioId)
			);
			
			// Desconectar sockets de conexiones eliminadas
			prev.forEach(conn => {
				if (!newConnections.includes(conn)) {
					conn.socket?.disconnect();
				}
			});
			
			return newConnections;
		});

		// Crear nuevas conexiones para simuladores que no tienen conexión
		runningSimulators.forEach((sim: any) => {
			setConnections(prev => {
				const exists = prev.some(conn => conn.lugarId === sim.lugarId && conn.espacioId === sim.espacioId);
				if (!exists) {
					const newConnection: SimulatorConnection = {
						id: `${sim.lugarId}-${sim.espacioId}`,
						lugarId: sim.lugarId,
						espacioId: sim.espacioId,
						socket: null,
						status: 'connecting',
						telemetry: null,
						lugarNombre: lugares.find(l => l.id === sim.lugarId)?.nombre || sim.lugarId,
						espacioNombre: espacios.find(e => e.id === sim.espacioId)?.nombre || sim.espacioId
					};

					console.log('Creating connection:', {
						lugarId: sim.lugarId,
						espacioId: sim.espacioId,
						lugarNombre: newConnection.lugarNombre,
						espacioNombre: newConnection.espacioNombre,
						espaciosLoaded: espacios.length,
						espacioExists: espacios.find(e => e.id === sim.espacioId)
					});

					// Crear conexión de socket
					const s = io('http://localhost:3000/iot-realtime', { transports: ['websocket'] });
					newConnection.socket = s;

					s.on('connect', () => {
						setConnections(current => 
							current.map(conn => 
								conn.id === newConnection.id 
									? { ...conn, status: 'connected' }
									: conn
							)
						);
						s.emit('subscribe_telemetry', { lugarId: sim.lugarId, espacioId: sim.espacioId });
					});

					s.on('subscription_confirmed', () => {
						setError('');
					});

					s.on('telemetry_data', (data) => {
						setConnections(current => 
							current.map(conn => 
								conn.id === newConnection.id 
									? { ...conn, telemetry: data, status: 'connected' }
									: conn
							)
						);
					});

					s.on('disconnect', () => {
						setConnections(current => 
							current.map(conn => 
								conn.id === newConnection.id 
									? { ...conn, status: 'disconnected' }
									: conn
							)
						);
					});

					s.on('connect_error', () => {
						setConnections(current => 
							current.map(conn => 
								conn.id === newConnection.id 
									? { ...conn, status: 'disconnected' }
									: conn
							)
						);
						setError('No se pudo conectar al socket');
					});

					return [...prev, newConnection];
				}
				return prev;
			});
		});
	}, [simulators, lugares, espacios]);

	// Cleanup al desmontar
	useEffect(() => {
		return () => {
			connections.forEach(conn => {
				conn.socket?.disconnect();
			});
		};
	}, []);

	return (
		<Box>
			<Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<Sensors color="primary" /> Telemetría en tiempo real
			</Typography>
			<Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
				Conexiones automáticas a simuladores activos
			</Typography>
			{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
			
			{connections.length === 0 ? (
				<Box sx={{ 
					textAlign: 'center', 
					py: 4,
					backgroundColor: 'grey.50',
					borderRadius: 2,
					border: '2px dashed',
					borderColor: 'grey.300'
				}}>
					<Typography variant="h6" color="text.secondary">
						No hay simuladores activos
					</Typography>
					<Typography variant="body2" color="text.secondary">
						Ve a "Dashboard IoT" {">"} "Simulador" para iniciar simuladores
					</Typography>
				</Box>
			) : (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
					{connections.map((connection) => {
						// Determinar estado más preciso basado en datos recientes
						const hasRecentData = connection.telemetry && connection.telemetry.timestamp;
						const isDataRecent = hasRecentData && 
							(new Date().getTime() - new Date(connection.telemetry.timestamp).getTime()) < 30000; // 30 segundos
						
						const actualStatus = hasRecentData && isDataRecent ? 'connected' : 
											connection.status === 'connecting' ? 'connecting' : 'disconnected';
						
						return (
							<Card key={connection.id} variant="outlined" sx={{ p: 2 }}>
								<Box sx={{ display: 'flex', justifyContent: 'between', alignItems: 'center', mb: 2 }}>
									<Typography variant="h6">
										{connection.lugarNombre} - {connection.espacioNombre}
									</Typography>
									<Chip 
										label={actualStatus === 'connected' ? 'Conectado' : actualStatus === 'connecting' ? 'Conectando...' : 'Desconectado'} 
										color={actualStatus === 'connected' ? 'success' : actualStatus === 'connecting' ? 'warning' : 'error'} 
										size="small"
									/>
								</Box>
							
							{connection.telemetry ? (
								<CardContent sx={{ pt: 0 }}>
									{/* Información del lugar y espacio */}
									<Box sx={{ mb: 3 }}>
										<Typography variant="body2" color="text.secondary">
											<Schedule sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
											{new Date(connection.telemetry.timestamp).toLocaleString()}
										</Typography>
									</Box>

									{/* Datos en tiempo real organizados por tema */}
									<Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600, color: 'primary.main' }}>
										📊 Datos en tiempo real
									</Typography>
									
									<Grid container spacing={2} sx={{ mb: 2 }}>
										{/* Tema: Clima */}
										<Grid item xs={6} sm={4} md={2.4}>
											<Box sx={{ textAlign: 'center', p: 0.5, bgcolor: 'primary.50', borderRadius: 1 }}>
												<Thermostat sx={{ fontSize: 18, color: 'primary.main', mb: 0.3 }} />
												<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
													Temperatura
												</Typography>
												<Typography variant="h6" color="primary" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
													{connection.telemetry.latest?.temperature}°C
												</Typography>
											</Box>
										</Grid>
										
										<Grid item xs={6} sm={4} md={2.4}>
											<Box sx={{ textAlign: 'center', p: 0.5, bgcolor: 'info.50', borderRadius: 1 }}>
												<WaterDrop sx={{ fontSize: 18, color: 'info.main', mb: 0.3 }} />
												<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
													Humedad
												</Typography>
												<Typography variant="h6" color="info.main" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
													{connection.telemetry.latest?.humidity}%
												</Typography>
											</Box>
										</Grid>

										{/* Tema: Calidad del aire */}
										<Grid item xs={6} sm={4} md={2.4}>
											<Box sx={{ textAlign: 'center', p: 0.5, bgcolor: 'warning.50', borderRadius: 1 }}>
												<Air sx={{ fontSize: 18, color: 'warning.main', mb: 0.3 }} />
												<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
													CO2
												</Typography>
												<Typography variant="h6" color="warning.main" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
													{connection.telemetry.latest?.co2} ppm
												</Typography>
											</Box>
										</Grid>

										{/* Tema: Ocupación */}
										<Grid item xs={6} sm={4} md={2.4}>
											<Box sx={{ textAlign: 'center', p: 0.5, bgcolor: 'success.50', borderRadius: 1 }}>
												<People sx={{ fontSize: 18, color: 'success.main', mb: 0.3 }} />
												<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
													Ocupación
												</Typography>
												<Typography variant="h6" color="success.main" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
													{connection.telemetry.latest?.occupancy}
												</Typography>
											</Box>
										</Grid>

										{/* Tema: Energía */}
										<Grid item xs={6} sm={4} md={2.4}>
											<Box sx={{ textAlign: 'center', p: 0.5, bgcolor: 'grey.50', borderRadius: 1 }}>
												<ElectricBolt sx={{ fontSize: 18, color: 'grey.700', mb: 0.3 }} />
												<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
													Potencia
												</Typography>
												<Typography variant="h6" color="grey.700" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
													{connection.telemetry.latest?.power} W
												</Typography>
											</Box>
										</Grid>
									</Grid>

									<Divider sx={{ my: 2 }} />

									{/* Promedios con fuentes más grandes */}
									<Box sx={{ mt: 2 }}>
										<Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: 'secondary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
											<TrendingUp sx={{ fontSize: 18 }} />
											Promedios (5 minutos)
										</Typography>
										
										<Grid container spacing={1.5}>
											<Grid item xs={12} sm={4}>
												<Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
													<Thermostat sx={{ fontSize: 16, color: 'primary.main', mb: 0.3 }} />
													<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
														Temperatura promedio
													</Typography>
													<Typography variant="h5" color="primary" sx={{ fontWeight: 700, fontSize: '1.5rem' }}>
														{connection.telemetry.aggregated?.avgTemperature5min}°C
													</Typography>
												</Box>
											</Grid>
											
											<Grid item xs={12} sm={4}>
												<Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'warning.50', borderRadius: 1, border: '1px solid', borderColor: 'warning.200' }}>
													<Air sx={{ fontSize: 16, color: 'warning.main', mb: 0.3 }} />
													<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
														CO2 promedio
													</Typography>
													<Typography variant="h5" color="warning.main" sx={{ fontWeight: 700, fontSize: '1.5rem' }}>
														{connection.telemetry.aggregated?.avgCo25min} ppm
													</Typography>
												</Box>
											</Grid>
											
											<Grid item xs={12} sm={4}>
												<Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'success.50', borderRadius: 1, border: '1px solid', borderColor: 'success.200' }}>
													<People sx={{ fontSize: 16, color: 'success.main', mb: 0.3 }} />
													<Typography variant="caption" display="block" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
														Ocupación máxima
													</Typography>
													<Typography variant="h5" color="success.main" sx={{ fontWeight: 700, fontSize: '1.5rem' }}>
														{connection.telemetry.aggregated?.maxOccupancy5min}
													</Typography>
												</Box>
											</Grid>
										</Grid>
									</Box>
								</CardContent>
							) : (
								actualStatus === 'connected' && 
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 2 }}>
									<CircularProgress size={20} />
									<Typography variant="body2">Esperando datos de telemetría...</Typography>
								</Box>
							)}
						</Card>
						);
					})}
				</Box>
			)}
		</Box>
	);
}
