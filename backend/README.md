# Leaderboard - Backend API

A robust, scalable backend system for the House Cup Leaderboard with real time updates and clean architecture.

## Features

- **Clean Architecture**: Well-structured codebase with separation of concerns
- **Real-time Updates**: WebSocket support for live leaderboard updates  
- **Time Window Filtering**: Support for 1 minute, 5 minutes, 1 hour, 24 hours, and all-time leaderboards
- **Data Persistence**: SQLite database with optimized queries and indexes
- **WebSocket Management**: Efficient room-based subscriptions with debouncing
- **Input Validation**: Robust data validation with Joi
- **Graceful Shutdown**: Proper cleanup of resources and connections
- **Comprehensive Logging**: Structured logging throughout the application

## Architecture

```
src/
├── controllers/          # Request/Response handlers
│   └── ApiController.js
├── database/            # Data access layer
│   └── DatabaseManager.js
├── services/            # Business logic layer
│   ├── EventService.js
│   └── WebSocketManager.js
├── validators/          # Input validation
│   └── EventValidator.js
├── utils/              # Utilities
│   └── logger.js
└── server.js           # Application entry point

scripts/                # Utility scripts
├── data_gen.py         # Python data generator
├── ingest-data.js      # Data ingestion from Python
data/                   # SQLite database files
logs/                   # Application logs
```

## Quick Start

### Prerequisites

- Node.js 16+ and npm
- Python 3.7+ (for data generation)

### Installation

1. **Clone and setup the project:**

```bash
# Navigate to project directory
cd backend

# Install dependencies
npm install 
```


2. **Create environment configuration:**

```bash
# .env file
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
```

3. **Start the server:**

```bash
# Development mode
npm run dev
```

> Note: To see live leaderboard updates, you must also run the data ingestion script in a separate terminal. See "Data Ingestion" below. Quick start with two terminals:

```bash
# Terminal 1 - start API/WebSocket server
npm run dev

# Terminal 2 - start data ingestion (via npm script)
npm run ingest

# To stop ingestion (if supported)
npm run ingest:stop

# Alternative (without npm script):
cd scripts && node ingest-data.js start
```

## API Endpoints

### Available Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Service information |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/events` | Ingest single event |

**Note**: The current implementation focuses on event ingestion and real-time WebSocket updates rather than REST API leaderboard endpoints.

### Event Data Format

```json
{
  "id": "uuid-string",
  "category": "Gryff|Slyth|Raven|Huff", 
  "points": 42,
  "timestamp": "2025-09-16T10:15:00Z"
}
```

### Time Windows

- `1m` - Last 1 minute
- `5m` - Last 5 minutes  
- `1h` - Last 1 hour
- `24h` - Last 24 hours
- `all` - All time (default)


## Data Ingestion

To generate continuous events for live updates, run the ingestion script while the server is running. The frontend will reflect updates in real time when both processes are active.

### Using the Built-in Data Generator

With the server running, start data ingestion in a separate terminal:

```bash
npm run ingest
```

See the Quick Start section above for the two-terminal workflow and an alternative command without npm scripts.

3. **Monitor the process:**
- View real-time stats in console
- Check logs: `tail -f logs/combined.log`
- Connect WebSocket client to see live updates

### Data Generation Statistics

The ingestion script provides real-time statistics:
```
Data Ingestion Stats: {
  runtime: "30s",
  totalEvents: 24,
  successful: 24,
  failed: 0,
  successRate: "100.0%",
  eventsPerSecond: 0.80
}
```

## Database Schema

### house_points Table
```sql
CREATE TABLE house_points (
  id TEXT PRIMARY KEY,           -- UUID
  category TEXT NOT NULL,        -- House name (Gryff/Slyth/Raven/Huff)
  points INTEGER NOT NULL,       -- Points awarded (1-1000)
  timestamp DATETIME NOT NULL,   -- Event timestamp
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_category ON house_points(category);
CREATE INDEX idx_timestamp ON house_points(timestamp);
CREATE INDEX idx_category_timestamp ON house_points(category, timestamp);
```

## 🔧 Key Components

### EventService
- Validates and ingests events
- Emits events for real-time updates
- Manages leaderboard generation with time windows
- Ensures all houses are represented in results

### WebSocketManager  
- Room-based subscription management
- Debounced updates (500ms) to prevent spam
- Caching with 5-second TTL
- Graceful client disconnect handling

### DatabaseManager
- SQLite database abstraction
- Optimized queries with proper indexing
- Time-based filtering with epoch comparison
- Connection health monitoring

### ValidationSystem
- UUID validation for event IDs
- House name validation (Gryff/Slyth/Raven/Huff)
- Points range validation (1-1000)
- Timestamp validation (max 1 hour past, 1 minute future)
