import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../ui/card';
import { Badge } from '../ui/badge';
import { Trophy, Clock } from 'lucide-react';

import { useLeaderboard } from '../../hooks/useLeaderboard';
import { processLeaderboardData, formatTimestamp } from '../../lib/leaderboard/utils';

import { LeaderboardChart } from './LeaderboardChart';
import { LeaderboardControls } from './LeaderboardControls';
import { ConnectionStatus } from './ConnectionStatus';
import { HouseLegend } from './HouseLegend';
import { ErrorMessage } from './ErrorMessage';

const HogwartsLeaderboard: React.FC = () => {
    const {
        leaderboard,
        timeWindow,
        loading,
        lastUpdated,
        connectionState,
        toggleLiveUpdates,
        requestLeaderboard,
        setTimeWindow,
    } = useLeaderboard();

    const processedData = processLeaderboardData(leaderboard);

    return (
        <div className="max-w-6xl mx-auto p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
            <Card className="col-span-full border-0 shadow-sm relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mx-3 sm:mx-5 gap-3 sm:gap-0">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                            <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-600 border border-black/15 p-[3px] sm:p-[5px] rounded-lg" />
                            Live Leaderboard
                        </CardTitle>
                        <CardDescription className="text-sm">
                            Current points distribution across houses
                        </CardDescription>
                    </div>
                    {lastUpdated && (
                        <Badge variant="outline" className="text-xs sm:text-sm w-fit">
                            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5" />
                            <span className="hidden sm:inline">Updated: </span>
                            {formatTimestamp(lastUpdated)}
                        </Badge>
                    )}
                </div>

                <CardHeader className="border-t pt-3 sm:pt-4">
                    <LeaderboardControls
                        timeWindow={timeWindow}
                        connectionState={connectionState}
                        loading={loading}
                        onTimeWindowChange={setTimeWindow}
                        onToggleLiveUpdates={toggleLiveUpdates}
                        onRequestLeaderboard={requestLeaderboard}
                    />
                </CardHeader>

                <CardContent className="px-3 sm:px-6">
                    <LeaderboardChart data={processedData} />
                </CardContent>

                <CardFooter className="border-t pt-3 sm:pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                    <HouseLegend data={processedData} />
                    <ConnectionStatus connectionState={connectionState} />
                </CardFooter>

                <ErrorMessage error={connectionState.error} />
            </Card>
        </div>
    );
};

export default HogwartsLeaderboard;