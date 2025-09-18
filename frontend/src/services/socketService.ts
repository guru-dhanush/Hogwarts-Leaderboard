import { io, Socket } from 'socket.io-client';
import { SOCKET_CONFIG } from '../lib/leaderboard/constant/leaderboard';
import type { SocketEmitOptions, ConnectionState } from '../types/leaderboard';

export class SocketService {
    private socket: Socket | null = null;
    private connectionState: ConnectionState = {
        connected: false,
        connecting: false,
        subscribed: false,
        error: null,
    };
    private stateUpdateCallback?: (state: ConnectionState) => void;

    constructor(onStateUpdate?: (state: ConnectionState) => void) {
        this.stateUpdateCallback = onStateUpdate;
    }

    private updateState(updates: Partial<ConnectionState>) {
        this.connectionState = { ...this.connectionState, ...updates };
        this.stateUpdateCallback?.(this.connectionState);
    }

    async connect(): Promise<void> {
        if (this.connectionState.connected || this.connectionState.connecting) {
            return;
        }

        this.updateState({ connecting: true, error: null });

        try {
            this.socket = io(SOCKET_CONFIG.url, SOCKET_CONFIG.options);

            this.socket.on('connect', () => {
                this.updateState({ connected: true, connecting: false });
            });

            this.socket.on('disconnect', () => {
                this.updateState({ connected: false, subscribed: false });
            });

            this.socket.on('connect_error', (err) => {
                this.updateState({
                    error: err.message || 'Connection failed',
                    connecting: false
                });
            });

        } catch (err) {
            this.updateState({
                error: err instanceof Error ? err.message : 'Connection failed',
                connecting: false
            });
        }
    }

    disconnect(): void {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.updateState({
                connected: false,
                subscribed: false,
                connecting: false
            });
        }
    }

    subscribe(options: SocketEmitOptions, onData?: (data: any) => void, onError?: (error: any) => void): void {
        if (!this.socket?.connected) return;

        this.socket.emit('subscribe', options);
        this.updateState({ subscribed: true });

        if (onData) {
            this.socket.on('data', onData);
        }

        if (onError) {
            this.socket.on('error', onError);
        }
    }

    unsubscribe(options: SocketEmitOptions): void {
        if (!this.socket?.connected) return;

        this.socket.emit('unsubscribe', options);
        this.updateState({ subscribed: false });
    }

    request(options: SocketEmitOptions): void {
        if (!this.socket?.connected) return;

        this.socket.emit('request', options);
    }

    getConnectionState(): ConnectionState {
        return { ...this.connectionState };
    }

    isConnected(): boolean {
        return this.socket?.connected ?? false;
    }
}