import type { LeaderboardEntry, LeaderboardData } from '../../types/leaderboard';
import { HOUSE_COLORS } from './constant/leaderboard';

export const processLeaderboardData = (data: LeaderboardEntry[]): LeaderboardData[] => {
    return data.map((entry, index) => ({
        ...entry,
        rank: index + 1,
        color: HOUSE_COLORS[entry.category as keyof typeof HOUSE_COLORS] || '#6b7280',
        fullName: entry.category,
    }));
};

export const formatTimestamp = (timestamp: string): string => {
    return new Date(timestamp).toLocaleTimeString();
};

export const formatNumber = (num: number): string => {
    return num.toLocaleString();
};

export const createGradientId = (category: string): string => {
    return `gradient-${category}`;
};