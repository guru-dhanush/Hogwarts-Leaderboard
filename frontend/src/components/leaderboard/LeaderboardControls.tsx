import React from 'react';
import { Button } from '../ui/button';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '../ui/select';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { TIME_WINDOWS } from '../../lib/leaderboard/constant/leaderboard';
import type { TimeWindow, ConnectionState } from '../../types/leaderboard';

interface LeaderboardControlsProps {
    timeWindow: TimeWindow;
    connectionState: ConnectionState;
    loading: boolean;
    onTimeWindowChange: (window: TimeWindow) => void;
    onToggleLiveUpdates: () => void;
    onRequestLeaderboard: () => void;
}

export const LeaderboardControls: React.FC<LeaderboardControlsProps> = ({
    timeWindow,
    connectionState,
    loading,
    onTimeWindowChange,
    onToggleLiveUpdates,
    onRequestLeaderboard,
}) => {
    return (
        <div className="flex sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
            <Select
                value={timeWindow}
                onValueChange={onTimeWindowChange}
                disabled={loading}
            >
                <SelectTrigger className="w-32 sm:w-40">
                    <SelectValue placeholder="Select window" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {Object.entries(TIME_WINDOWS).map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                                {label}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    onClick={onToggleLiveUpdates}
                    disabled={!connectionState.connected}
                    className="text-xs sm:text-sm px-2 sm:px-3"
                >
                    {connectionState.subscribed ? (
                        <>
                            <Pause className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">Stop Live Updates</span>
                            <span className="sm:hidden">Stop</span>
                        </>
                    ) : (
                        <>
                            <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            <span className="hidden sm:inline">Start Live Updates</span>
                            <span className="sm:hidden">Start</span>
                        </>
                    )}
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onRequestLeaderboard}
                    disabled={!connectionState.connected}
                    className="px-2 sm:px-3"
                >
                    <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
            </div>
        </div>
    );
};