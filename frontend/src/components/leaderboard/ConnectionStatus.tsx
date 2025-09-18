import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import type { ConnectionState } from '../../types/leaderboard';

interface ConnectionStatusProps {
    connectionState: ConnectionState;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
    connectionState
}) => {
    const { connected, connecting } = connectionState;

    return (
        <div className="flex items-center gap-2 sm:gap-3">
            {connected ? (
                <>
                    <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
                    <span className="text-xs sm:text-sm font-medium text-green-700">
                        Connected
                    </span>
                </>
            ) : (
                <>
                    <WifiOff className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
                    <span className="text-xs sm:text-sm font-medium text-red-700">
                        {connecting ? 'Connecting...' : 'Disconnected'}
                    </span>
                </>
            )}
        </div>
    );
};