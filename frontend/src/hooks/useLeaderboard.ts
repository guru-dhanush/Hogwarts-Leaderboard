import { useState, useEffect, useCallback, useRef } from 'react';
import { SocketService } from '../services/socketService';
import type { LeaderboardEntry, ConnectionState, TimeWindow } from '../types/leaderboard';

interface UseLeaderboardReturn {
    leaderboard: LeaderboardEntry[];
    timeWindow: TimeWindow;
    loading: boolean;
    lastUpdated: string | null;
    connectionState: ConnectionState;
    connect: () => void;
    disconnect: () => void;
    toggleLiveUpdates: () => void;
    requestLeaderboard: () => void;
    setTimeWindow: (window: TimeWindow) => void;
}

export const useLeaderboard = (): UseLeaderboardReturn => {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [timeWindow, setTimeWindowState] = useState<TimeWindow>('all');
    const [loading, setLoading] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<string | null>(null);
    const [connectionState, setConnectionState] = useState<ConnectionState>({
        connected: false,
        connecting: false,
        subscribed: false,
        error: null,
    });

    const socketServiceRef = useRef<SocketService | null>(null);

    useEffect(() => {
        socketServiceRef.current = new SocketService(setConnectionState);
        return () => {
            socketServiceRef.current?.disconnect();
        };
    }, []);

    const connect = useCallback(() => {
        socketServiceRef.current?.connect();
    }, []);

    const disconnect = useCallback(() => {
        socketServiceRef.current?.disconnect();
    }, []);

    const handleDataReceived = useCallback((response: any) => {
        if (response.type === 'leaderboard') {
            setLeaderboard(response.data.data);
            setTimeWindowState(response.data.timeWindow);
            setLastUpdated(response.data.timestamp);
            setLoading(false);
        }
    }, []);

    const handleError = useCallback((error: any) => {
        setConnectionState(prev => ({ ...prev, error: error.message }));
        setLoading(false);
    }, []);

    const toggleLiveUpdates = useCallback(() => {
        const socketService = socketServiceRef.current;
        if (!socketService?.isConnected()) return;

        const currentState = socketService.getConnectionState();

        if (currentState.subscribed) {
            socketService.unsubscribe({ type: 'leaderboard' });
        } else {
            setLoading(true);
            socketService.subscribe(
                { type: 'leaderboard', options: { timeWindow } },
                handleDataReceived,
                handleError
            );
        }
    }, [timeWindow, handleDataReceived, handleError]);

    const requestLeaderboard = useCallback(() => {
        const socketService = socketServiceRef.current;
        if (!socketService?.isConnected()) return;

        setLoading(true);
        socketService.request({ type: 'leaderboard', options: { timeWindow } });
    }, [timeWindow]);

    const setTimeWindow = useCallback((newWindow: TimeWindow) => {
        setTimeWindowState(newWindow);
        const socketService = socketServiceRef.current;
        const currentState = socketService?.getConnectionState();

        if (socketService?.isConnected() && currentState?.subscribed) {
            setLoading(true);
            socketService.subscribe(
                { type: 'leaderboard', options: { timeWindow: newWindow } },
                handleDataReceived,
                handleError
            );
        }
    }, [handleDataReceived, handleError]);

    // Auto-connect on mount
    useEffect(() => {
        connect();
    }, [connect]);

    return {
        leaderboard,
        timeWindow,
        loading,
        lastUpdated,
        connectionState,
        connect,
        disconnect,
        toggleLiveUpdates,
        requestLeaderboard,
        setTimeWindow,
    };
};