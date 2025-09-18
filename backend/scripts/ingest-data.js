// scripts/ingest-data.js
const { spawn } = require('child_process');
const axios = require('axios');
const logger = require('../src/utils/logger');
const path = require('path');
const os = require('os');

class DataIngestionManager {
    constructor(apiUrl = 'http://localhost:3001', pythonScript = 'data_gen.py') {
        this.apiUrl = apiUrl;
        this.pythonScript = path.join(__dirname, pythonScript);
        this.pythonProcess = null;
        this.isRunning = false;
        this.statsInterval = null;
        this.stats = {
            totalEvents: 0,
            successfulEvents: 0,
            failedEvents: 0,
            startTime: null
        };
    }

    /**
     * Get the correct Python command based on the platform
     */
    getPythonCommand() {
        const platform = os.platform();
        if (platform === 'win32') {
            return 'python';
        } else {
            return 'python3';
        }
    }

    /**
     * Start data ingestion from Python script
     */
    async start() {
        if (this.isRunning) {
            logger.warn('Data ingestion is already running');
            return;
        }

        try {
            await this.testApiConnection();

            logger.info('Starting data ingestion process...');
            this.stats.startTime = new Date();
            this.isRunning = true;

            const pythonCmd = this.getPythonCommand();
            logger.info(`Using Python command: ${pythonCmd}`);

            this.pythonProcess = spawn(pythonCmd, [this.pythonScript], {
                stdio: ['ignore', 'pipe', 'pipe'],
                shell: true
            });

            this.pythonProcess.stdout.on('data', (data) => {
                this.handlePythonOutput(data.toString());
            });

            this.pythonProcess.stderr.on('data', (data) => {
                logger.error('Python script error:', data.toString());
            });

            this.pythonProcess.on('close', (code) => {
                logger.info(`Python data generator process exited with code ${code}`);
                this.isRunning = false;
                this.stopStatsReporting();
            });

            this.pythonProcess.on('error', (error) => {
                logger.error('Failed to start Python process:', error);
                this.isRunning = false;
            });

            this.startStatsReporting();

            logger.info('Data ingestion process started successfully');

        } catch (error) {
            logger.error('Failed to start data ingestion:', error);
            this.isRunning = false;
            throw error;
        }
    }

    /**
     * Stop data ingestion
     */
    stop() {
        if (!this.isRunning) {
            logger.warn('Data ingestion is not running');
            return;
        }

        logger.info('Stopping data ingestion process...');

        if (this.pythonProcess) {
            this.pythonProcess.kill('SIGTERM');
        }

        this.stopStatsReporting();
        this.isRunning = false;

        logger.info('Data ingestion process stopped');
    }

    /**
     * Test API connection
     */
    async testApiConnection() {
        try {
            const response = await axios.get(`${this.apiUrl}/api/health`, {
                timeout: 5000
            });

            if (response.status !== 200) {
                throw new Error(`API health check failed with status: ${response.status}`);
            }

            logger.info('API connection test successful');
        } catch (error) {
            logger.error('API connection test failed:', error.message);
            throw new Error(`Cannot connect to API at ${this.apiUrl}. Make sure the server is running.`);
        }
    }

    /**
     * Handle output from Python script
     */
    async handlePythonOutput(output) {
        const lines = output.trim().split('\n').filter(line => line.trim());

        for (const line of lines) {
            try {
                const event = JSON.parse(line);
                await this.ingestEvent(event);
                this.stats.totalEvents++;
                this.stats.successfulEvents++;

            } catch (error) {
                logger.error('Failed to process event:', { line, error: error.message });
                this.stats.totalEvents++;
                this.stats.failedEvents++;
            }
        }
    }

    /**
     * Send event to API
     */
    async ingestEvent(event) {
        try {
            const response = await axios.post(`${this.apiUrl}/api/events`, event, {
                timeout: 5000,
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.status !== 201) {
                throw new Error(`API returned status: ${response.status}`);
            }

        } catch (error) {
            if (error.response) {
                logger.error('API error response:', {
                    status: error.response.status,
                    data: error.response.data
                });
            }
            throw error;
        }
    }

    /**
     * Start periodic stats reporting
     */
    startStatsReporting() {
        this.statsInterval = setInterval(() => {
            this.reportStats();
        }, 30000);
    }

    /**
     * Stop periodic stats reporting
     */
    stopStatsReporting() {
        if (this.statsInterval) {
            clearInterval(this.statsInterval);
            this.statsInterval = null;
        }
    }

    /**
     * Report current statistics
     */
    reportStats() {
        const runtime = this.stats.startTime ?
            Math.round((Date.now() - this.stats.startTime.getTime()) / 1000) : 0;

        const eventsPerSecond = runtime > 0 ? (this.stats.totalEvents / runtime).toFixed(2) : 0;
        const successRate = this.stats.totalEvents > 0 ?
            ((this.stats.successfulEvents / this.stats.totalEvents) * 100).toFixed(1) : 0;

        logger.info(`Data Ingestion Stats:", {
            runtime: ${runtime}s,
            totalEvents: ${this.stats.totalEvents},
            successful: ${this.stats.successfulEvents},
            failed: ${this.stats.failedEvents},
            successRate: ${successRate} % ,
            eventsPerSecond:${eventsPerSecond}
        }`);

    }

    /**
     * Get current statistics
     */
    getStats() {
        return {
            ...this.stats,
            isRunning: this.isRunning,
            runtime: this.stats.startTime ?
                Math.round((Date.now() - this.stats.startTime.getTime()) / 1000) : 0
        };
    }
}

// CLI interface
if (require.main === module) {
    const ingestionManager = new DataIngestionManager();

    const command = process.argv[2];

    switch (command) {
        case 'start':
            ingestionManager.start().catch(error => {
                logger.error('Failed to start ingestion:', error);
                process.exit(1);
            });
            break;

        case 'stop':
            ingestionManager.stop();
            break;

        default:
            console.log('Usage: node ingest-data.js [start|stop]');
            console.log('  start - Start data ingestion from Python script');
            console.log('  stop  - Stop data ingestion');
            process.exit(1);
    }

    // Handle graceful shutdown
    process.on('SIGINT', () => {
        logger.info('Received SIGINT, stopping data ingestion...');
        ingestionManager.stop();
        process.exit(0);
    });

    process.on('SIGTERM', () => {
        logger.info('Received SIGTERM, stopping data ingestion...');
        ingestionManager.stop();
        process.exit(0);
    });
}

module.exports = DataIngestionManager;