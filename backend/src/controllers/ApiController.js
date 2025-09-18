const logger = require('../utils/logger');
const { ValidationError } = require('../validators/EventValidator');

class ApiController {
    constructor(eventService) {
        this.eventService = eventService;
    }

    /**
     * Handle single event ingestion
     */
    async ingestEvent(req, res) {
        try {
            const event = await this.eventService.ingestEvent(req.body);

            res.status(201).json({
                success: true,
                message: 'Event ingested successfully',
                data: event
            });

        } catch (error) {
            this.handleError(res, error, 'Failed to ingest event');
        }
    }

    /**
     * Health check endpoint
     */
    async healthCheck(req, res) {
        try {
            const isHealthy = this.eventService.db.isHealthy();
            const status = isHealthy ? 200 : 503;

            res.status(status).json({
                success: isHealthy,
                status: isHealthy ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            });

        } catch (error) {
            res.status(503).json({
                success: false,
                status: 'unhealthy',
                error: 'Service unavailable'
            });
        }
    }

    /**
     * Centralized error handling
     */
    handleError(res, error, message) {
        logger.error(`${message}:`, error);

        if (error instanceof ValidationError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
                details: error.details
            });
        } else if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
            res.status(409).json({
                success: false,
                message: 'Event with this ID already exists'
            });
        } else {
            res.status(500).json({
                success: false,
                message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
            });
        }
    }
}

module.exports = ApiController;