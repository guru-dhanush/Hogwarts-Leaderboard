// src/services/WebSocketManager.js
const { Server } = require('socket.io');
const logger = require('../utils/logger');

class WebSocketManager {
    constructor(server, eventService) {
        this.io = new Server(server, {
            cors: {
                origin: process.env.FRONTEND_URL || "http://localhost:3000",
                methods: ["GET", "POST"]
            }
        });

        this.eventService = eventService;

        // Debouncing and caching
        this.updateDebouncer = new Map();
        this.leaderboardCache = new Map();
        this.cacheTimeout = 5000;

        // Event constants
        this.EVENTS = {
            CLIENT: {
                SUBSCRIBE: 'subscribe',
                UNSUBSCRIBE: 'unsubscribe',
                REQUEST: 'request'
            },
            SERVER: {
                DATA: 'data',
                ERROR: 'error',
                CONNECTED: 'connected',
                SHUTDOWN: 'shutdown'
            }
        };

        this.setupEventListeners();
        this.setupSocketHandlers();
    }

    /**
     * Setup event listeners from EventService
     */
    setupEventListeners() {
        this.eventService.on('newEvent', (event) => {
            this.handleNewEventOptimized(event);
        });

        logger.info('WebSocket event listeners setup completed');
    }

    /**
     * Setup Socket.IO connection handlers
     */
    setupSocketHandlers() {
        this.io.on('connection', (socket) => {
            logger.info(`Client connected: ${socket.id}`);

            socket.data.subscriptions = new Set();
            socket.data.connectedAt = new Date();

            socket.on(this.EVENTS.CLIENT.SUBSCRIBE, (data) => {
                this.handleSubscription(socket, data);
            });

            socket.on(this.EVENTS.CLIENT.UNSUBSCRIBE, (data) => {
                this.handleUnsubscription(socket, data);
            });

            socket.on(this.EVENTS.CLIENT.REQUEST, async (data) => {
                await this.handleDataRequest(socket, data);
            });

            socket.on('disconnect', () => {
                this.handleClientDisconnect(socket);
            });

            socket.emit(this.EVENTS.SERVER.CONNECTED, {
                clientId: socket.id,
                timestamp: new Date().toISOString(),
                message: 'Connected to Hogwarts Leaderboard'
            });
        });

        logger.info('Socket.IO handlers setup completed');
    }

    /**
     * Handle subscription requests (unified for all types)
     */
    async handleSubscription(socket, data) {
        try {
            const { type, options = {} } = data;

            if (!type) {
                return this.sendError(socket, 'subscription_failed', 'Subscription type is required');
            }

            switch (type) {
                case 'leaderboard':
                    await this.subscribeToLeaderboard(socket, options);
                    break;

                case 'events':
                    this.subscribeToEvents(socket, options);
                    break;

                default:
                    this.sendError(socket, 'invalid_subscription', `Unknown subscription type: ${type}`);
            }

        } catch (error) {
            logger.error('Failed to handle subscription:', error);
            this.sendError(socket, 'subscription_failed', 'Failed to process subscription');
        }
    }

    /**
     * Subscribe client to leaderboard updates
     */
    async subscribeToLeaderboard(socket, options) {
        const timeWindow = options.timeWindow || 'all';
        const roomName = `leaderboard:${timeWindow}`;

        // If already subscribed to the same time window, just respond with current data
        if (socket.data.timeWindow === timeWindow) {
            const leaderboard = await this.getCachedLeaderboard(timeWindow);
            socket.emit(this.EVENTS.SERVER.DATA, {
                type: 'leaderboard',
                action: 'subscribed',
                timeWindow,
                data: leaderboard
            });
            logger.debug(`Client ${socket.id} re-subscribed to same time window (${timeWindow}), skipped room change`);
            return;
        }

        // Leave any existing leaderboard rooms to avoid duplicate updates
        for (const room of socket.rooms) {
            if (room.startsWith('leaderboard:')) {
                socket.leave(room);
            }
        }

        // Join new room and update socket data
        socket.join(roomName);
        socket.data.subscriptions.add('leaderboard');
        socket.data.timeWindow = timeWindow;

        // Send current leaderboard data
        const leaderboard = await this.getCachedLeaderboard(timeWindow);
        socket.emit(this.EVENTS.SERVER.DATA, {
            type: 'leaderboard',
            action: 'subscribed',
            timeWindow,
            data: leaderboard
        });

        logger.debug(`Client ${socket.id} subscribed to leaderboard updates (${timeWindow})`);
    }

    /**
     * Subscribe client to raw events
     */
    subscribeToEvents(socket, options) {
        socket.join('raw-events');
        socket.data.subscriptions.add('events');

        socket.emit(this.EVENTS.SERVER.DATA, {
            type: 'events',
            action: 'subscribed',
            message: 'Subscribed to raw event updates'
        });

        logger.debug(`Client ${socket.id} subscribed to raw events`);
    }

    /**
     * Handle unsubscription requests
     */
    handleUnsubscription(socket, data) {
        const { type } = data;

        switch (type) {
            case 'leaderboard':
                this.unsubscribeFromLeaderboard(socket);
                break;

            case 'events':
                this.unsubscribeFromEvents(socket);
                break;

            case 'all':
                this.unsubscribeFromAll(socket);
                break;
        }
    }

    /**
     * Unsubscribe from leaderboard updates
     */
    unsubscribeFromLeaderboard(socket) {
        // Leave all leaderboard rooms dynamically (covers new windows like '1m', etc.)
        for (const room of socket.rooms) {
            if (room.startsWith('leaderboard:')) {
                socket.leave(room);
            }
        }

        socket.data.subscriptions.delete('leaderboard');
        delete socket.data.timeWindow;

        socket.emit(this.EVENTS.SERVER.DATA, {
            type: 'leaderboard',
            action: 'unsubscribed'
        });

        logger.debug(`Client ${socket.id} unsubscribed from leaderboard updates`);
    }

    /**
     * Unsubscribe from raw events
     */
    unsubscribeFromEvents(socket) {
        socket.leave('raw-events');
        socket.data.subscriptions.delete('events');

        socket.emit(this.EVENTS.SERVER.DATA, {
            type: 'events',
            action: 'unsubscribed'
        });

        logger.debug(`Client ${socket.id} unsubscribed from raw events`);
    }

    /**
     * Unsubscribe from all updates
     */
    unsubscribeFromAll(socket) {
        this.unsubscribeFromLeaderboard(socket);
        this.unsubscribeFromEvents(socket);
    }

    /**
     * Handle one-time data requests
     */
    async handleDataRequest(socket, data) {
        try {
            const { type, options = {} } = data;

            switch (type) {
                case 'leaderboard':
                    await this.sendLeaderboardData(socket, options);
                    break;
                default:
                    this.sendError(socket, 'invalid_request', `Unknown request type: ${type}`);
            }

        } catch (error) {
            logger.error('Failed to handle data request:', error);
            this.sendError(socket, 'request_failed', 'Failed to fetch data');
        }
    }

    /**
     * Send leaderboard data for one-time request
     */
    async sendLeaderboardData(socket, options) {
        const timeWindow = options.timeWindow || 'all';
        const leaderboard = await this.getCachedLeaderboard(timeWindow);

        socket.emit(this.EVENTS.SERVER.DATA, {
            type: 'leaderboard',
            action: 'response',
            timeWindow,
            data: leaderboard
        });
    }


    /**
     * Handle client disconnect
     */
    handleClientDisconnect(socket) {
        logger.info(`Client disconnected: ${socket.id}`);
    }

    /**
     * Optimized event handling with debouncing
     */
    handleNewEventOptimized(event) {
        this.clearLeaderboardCache();
        this.broadcastRawEvent(event);
        const activeRooms = this.getActiveLeaderboardRooms();
        activeRooms.forEach(roomName => {
            this.debounceLeaderboardUpdate(roomName);
        });
    }

    /**
     * Get active leaderboard rooms
     */
    getActiveLeaderboardRooms() {
        const rooms = Array.from(this.io.sockets.adapter.rooms.keys());
        return rooms.filter(room => room.startsWith('leaderboard:') &&
            this.io.sockets.adapter.rooms.get(room).size > 0);
    }

    /**
     * Debounce leaderboard updates to prevent spam
     */
    debounceLeaderboardUpdate(roomName) {
        if (this.updateDebouncer.has(roomName)) {
            clearTimeout(this.updateDebouncer.get(roomName));
        }

        const timeoutId = setTimeout(async () => {
            await this.broadcastLeaderboardUpdate(roomName);
            this.updateDebouncer.delete(roomName);
        }, 500);

        this.updateDebouncer.set(roomName, timeoutId);
    }

    /**
     * Broadcast leaderboard update to specific room
     */
    async broadcastLeaderboardUpdate(roomName) {
        try {
            const timeWindow = roomName.split(':')[1];
            const leaderboard = await this.getCachedLeaderboard(timeWindow);

            this.io.to(roomName).emit(this.EVENTS.SERVER.DATA, {
                type: 'leaderboard',
                action: 'update',
                timeWindow,
                data: leaderboard
            });

            logger.debug(`Broadcasted leaderboard update for: ${timeWindow}`);

        } catch (error) {
            logger.error(`Failed to broadcast leaderboard update for ${roomName}:`, error);
        }
    }

    /**
     * Broadcast raw event to subscribed clients
     */
    broadcastRawEvent(event) {
        this.io.to('raw-events').emit(this.EVENTS.SERVER.DATA, {
            type: 'event',
            action: 'new',
            data: event,
            timestamp: new Date().toISOString()
        });

        logger.debug(`Broadcasted new event: ${event.category} +${event.points}`);
    }

    /**
     * Get cached leaderboard or fetch new one
     */
    async getCachedLeaderboard(timeWindow) {
        const cacheKey = `leaderboard:${timeWindow}`;
        const cached = this.leaderboardCache.get(cacheKey);

        // Return cached if valid
        if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
            return cached.data;
        }

        const leaderboard = await this.eventService.getLeaderboard(timeWindow);

        this.leaderboardCache.set(cacheKey, {
            data: leaderboard,
            timestamp: Date.now()
        });

        return leaderboard;
    }

    /**
     * Clear leaderboard cache
     */
    clearLeaderboardCache() {
        this.leaderboardCache.clear();
    }

    /**
     * Send error to client
     */
    sendError(socket, type, message) {
        socket.emit(this.EVENTS.SERVER.ERROR, {
            type,
            message,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Cleanup and shutdown
     */
    async shutdown() {
        try {

            for (const timeoutId of this.updateDebouncer.values()) {
                clearTimeout(timeoutId);
            }
            this.updateDebouncer.clear();


            this.clearLeaderboardCache();


            this.io.emit(this.EVENTS.SERVER.SHUTDOWN, {
                message: 'Server is shutting down',
                timestamp: new Date().toISOString()
            });


            this.io.close();

            logger.info('WebSocket manager shutdown completed');
        } catch (error) {
            logger.error('Error during WebSocket manager shutdown:', error);
        }
    }
}

module.exports = WebSocketManager;