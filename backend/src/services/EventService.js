const DatabaseManager = require('../database/DatabaseManager');
const { HOUSES } = require('../utils/constant');
const logger = require('../utils/logger');
const EventValidator = require('../validators/EventValidator');
const EventEmitter = require('events');

class EventService extends EventEmitter {
    constructor(databaseManager = null) {
        super();
        this.db = databaseManager || new DatabaseManager();
        this.validator = new EventValidator();
        this.houses = HOUSES;
    }

    /**
     * Initialize the service
     */
    async initialize() {
        try {
            await this.db.connect();
            logger.info('EventService initialized successfully');
        } catch (error) {
            logger.error('Failed to initialize EventService:', error);
            throw error;
        }
    }

    /**
     * Ingest a single house points event
     */
    async ingestEvent(eventData) {
        try {

            const validatedEvent = this.validator.validateEvent(eventData);

            await this.db.insertRecord(validatedEvent);

            this.emit('newEvent', validatedEvent);

            logger.info(`Event ingested: ${validatedEvent.category} +${validatedEvent.points}`);
            return validatedEvent;

        } catch (error) {
            logger.error('Failed to ingest event:', error);
            throw error;
        }
    }

    /**
    * Get leaderboard for a specific time window
    */
    async getLeaderboard(timeWindow = 'all') {
        try {
            const totals = await this.db.getLeaderboardData(timeWindow);


            const leaderboard = this.ensureAllHouses(totals);

            logger.debug(`Leaderboard generated for time window: ${timeWindow}`);
            return {
                timeWindow,
                data: leaderboard,
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            logger.error('Failed to get leaderboard:', error);
            throw error;
        }
    }

    /**
     * Ensure all houses are represented in leaderboard
     */
    ensureAllHouses(totals) {
        const leaderboard = {};

        this.houses.forEach(house => {
            leaderboard[house] = {
                category: house,
                total_points: 0,
                event_count: 0
            };
        });

        totals.forEach(house => {
            leaderboard[house.category] = house;
        });

        return Object.values(leaderboard)
            .sort((a, b) => b.total_points - a.total_points);
    }

    /**
     * Cleanup and shutdown
     */
    async shutdown() {
        try {
            await this.db.disconnect();
            this.removeAllListeners();
            logger.info('EventService shutdown completed');
        } catch (error) {
            logger.error('Error during EventService shutdown:', error);
            throw error;
        }
    }
}

module.exports = EventService;