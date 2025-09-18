export interface LeaderboardEntry {
    category: string;
    total_points: number;
    event_count: number;
}

export interface LeaderboardData extends LeaderboardEntry {
    rank: number;
    color: string;
    fullName: string;
}

export interface SocketResponse {
    type: string;
    data: {
        data: LeaderboardEntry[];
        timeWindow: string;
        timestamp: string;
    };
}

export interface SocketEmitOptions {
    type: string;
    options?: {
        timeWindow?: string;
    };
}

export type TimeWindow = '1m' | '5m' | '1h' | '24h' | 'all';

export interface ConnectionState {
    connected: boolean;
    connecting: boolean;
    subscribed: boolean;
    error: string | null;
}