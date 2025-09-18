require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');

const EventService = require('./services/EventService');
const ApiController = require('./controllers/ApiController');
const WebSocketManager = require('./services/WebSocketManager');
const logger = require('./utils/logger');

class HogwartsLeaderboardServer {
    constructor() {
        this.app = express();
        this.server = http.createServer(this.app);
        this.port = process.env.PORT || 3001;

        this.eventService = null;
        this.apiController = null;
        this.webSocketManager = null;

        this.setupMiddleware();
        this.setupGracefulShutdown();
    }

    /**
     * Setup Express middleware
     */
    setupMiddleware() {
        this.app.use(cors({
            origin: "*",
            credentials: true
        }));

        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true }));

    }

    /**
     * Initialize all services
     */
    async initializeServices() {
        try {
            this.eventService = new EventService();
            await this.eventService.initialize();
            this.apiController = new ApiController(this.eventService);
            this.webSocketManager = new WebSocketManager(this.server, this.eventService);

            logger.info('All services initialized successfully');
        } catch (error) {
            logger.error('Failed to initialize services:', error);
            throw error;
        }
    }

    /**
     * Setup API routes
     */
    setupRoutes() {
        const router = express.Router();

        router.get('/health', this.apiController.healthCheck.bind(this.apiController));

        router.post('/events', this.apiController.ingestEvent.bind(this.apiController));

        this.app.use('/api', router);

        this.app.get('/', (req, res) => {
            res.json({
                service: 'Hogwarts Leaderboard API',
                version: '1.0.0',
                status: 'running',
                documentation: '/api/docs',
                health: '/api/health'
            });
        });

        this.app.use('*', (req, res) => {
            res.status(404).json({
                success: false,
                message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
                availableEndpoints: '/api/docs'
            });
        });

        this.app.use((error, req, res, next) => {
            logger.error('Unhandled error:', error);

            res.status(500).json({
                success: false,
                message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
            });
        });

        logger.info('API routes setup completed');
    }

    /**
     * Start the server
     */
    async start() {
        try {
            await this.initializeServices();
            this.setupRoutes();

            this.server.listen(this.port, () => {
                logger.info(`Hogwarts Leaderboard Server running on port ${this.port}`);
                logger.info(`Health Check: http://localhost:${this.port}/api/health`);
                logger.info(`WebSocket: ws://localhost:${this.port}`);
            });

        } catch (error) {
            logger.error('Failed to start server:', error);
            process.exit(1);
        }
    }

    /**
     * Graceful shutdown handling
     */
    setupGracefulShutdown() {
        const shutdown = async (signal) => {
            logger.info(`Received ${signal}. Starting graceful shutdown...`);

            try {
                this.server.close(() => {
                    logger.info('HTTP server closed');
                });

                if (this.webSocketManager) {
                    await this.webSocketManager.shutdown();
                }

                if (this.eventService) {
                    await this.eventService.shutdown();
                }

                logger.info('Graceful shutdown completed');
                process.exit(0);

            } catch (error) {
                logger.error('Error during shutdown:', error);
                process.exit(1);
            }
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

        process.on('uncaughtException', (error) => {
            logger.error('Uncaught Exception:', error);
            shutdown('uncaughtException');
        });

        process.on('unhandledRejection', (reason, promise) => {
            logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
            shutdown('unhandledRejection');
        });
    }
}

if (require.main === module) {
    const server = new HogwartsLeaderboardServer();
    server.start();
}

module.exports = HogwartsLeaderboardServer;