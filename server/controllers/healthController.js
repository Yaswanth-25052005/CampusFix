/**
 * Health check controller.
 * Returns service status and runtime metadata.
 */
export const getHealthStatus = (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'CampusFix API',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
