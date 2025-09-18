const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const logger = require('../utils/logger');

class DatabaseManager {
    constructor(dbPath = null) {
        this.dbPath = dbPath || path.join(__dirname, '../../data/hogwarts.db');
        this.db = null;
        this.isConnected = false;
    }

    /**
     * Initialize database connection and create tables if they don't exist
     */
    async connect() {
        try {
            await this.ensureDataDirectory();
            this.db = new sqlite3.Database(this.dbPath);
            await this.createTables();
            this.isConnected = true;
            logger.info(`Database connected: ${this.dbPath}`);
        } catch (error) {
            logger.error('Database connection failed:', error);
            throw error;
        }
    }

    /**
     * Ensure data directory exists
     */
    async ensureDataDirectory() {
        const fs = require('fs').promises;
        const dataDir = path.dirname(this.dbPath);

        try {
            await fs.access(dataDir);
        } catch {
            await fs.mkdir(dataDir, { recursive: true });
            logger.info(`Created data directory: ${dataDir}`);
        }
    }

    /**
     * Create necessary tables
     */
    async createTables() {
        const createTableSQL = `
      CREATE TABLE IF NOT EXISTS house_points (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        points INTEGER NOT NULL,
        timestamp DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_category ON house_points(category);
      CREATE INDEX IF NOT EXISTS idx_timestamp ON house_points(timestamp);
      CREATE INDEX IF NOT EXISTS idx_category_timestamp ON house_points(category, timestamp);
    `;

        return new Promise((resolve, reject) => {
            this.db.exec(createTableSQL, (err) => {
                if (err) {
                    logger.error('Failed to create tables:', err);
                    reject(err);
                } else {
                    logger.info('Database tables created/verified');
                    resolve();
                }
            });
        });
    }

    /**
     * Insert a house points record
     */
    async insertRecord(record) {
        const { id, category, points, timestamp } = record;

        const insertSQL = `
      INSERT INTO house_points (id, category, points, timestamp)
      VALUES (?, ?, ?, ?)
    `;

        return new Promise((resolve, reject) => {
            this.db.run(insertSQL, [id, category, points, timestamp], function (err) {
                if (err) {
                    logger.error('Failed to insert record:', err);
                    reject(err);
                } else {
                    logger.debug(`Record inserted with id: ${id}`);
                    resolve(this.lastID);
                }
            });
        });
    }

    /**
     * Get categorized totals for a specific time window
     * @param {string} timeWindow - Time window ('5m', '1h', '24h', 'all')
     */
    async getLeaderboardData(timeWindow = 'all') {
        let sql = `
      SELECT 
        category,
        SUM(points) as total_points,
        COUNT(*) as event_count
      FROM house_points
    `;

        // Convert time window to minutes for SQLite
        let timeWindowMinutes = null;
        if (timeWindow === '1m') {
            timeWindowMinutes = 1;
        }
        else if (timeWindow === '5m') {
            timeWindowMinutes = 5;
        } else if (timeWindow === '1h') {
            timeWindowMinutes = 60;
        } else if (timeWindow === '24h') {
            timeWindowMinutes = 24 * 60;
        }

        if (timeWindowMinutes) {
            // Compare using epoch seconds to handle ISO-8601 strings with timezone correctly
            sql += ` WHERE strftime('%s', timestamp) >= strftime('%s', 'now', '-${timeWindowMinutes} minutes')`;
        }

        sql += ` GROUP BY category ORDER BY total_points DESC`;

        return new Promise((resolve, reject) => {
            this.db.all(sql, [], (err, rows) => {
                if (err) {
                    logger.error('Failed to get categorized totals:', err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    /**
   * Get database statistics
   */
    async getStats() {
        const sql = `
      SELECT 
        COUNT(*) as total_events,
        MIN(timestamp) as earliest_event,
        MAX(timestamp) as latest_event,
        SUM(points) as total_points
      FROM house_points
    `;

        return new Promise((resolve, reject) => {
            this.db.get(sql, [], (err, row) => {
                if (err) {
                    logger.error('Failed to get stats:', err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Close database connection
     */
    async disconnect() {
        if (this.db && this.isConnected) {
            return new Promise((resolve) => {
                this.db.close((err) => {
                    if (err) {
                        logger.error('Error closing database:', err);
                    } else {
                        logger.info('Database connection closed');
                    }
                    this.isConnected = false;
                    resolve();
                });
            });
        }
    }

    /**
     * Check if database is connected
     */
    isHealthy() {
        return this.isConnected && this.db !== null;
    }
}

module.exports = DatabaseManager;