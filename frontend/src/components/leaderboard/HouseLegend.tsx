import React from 'react';
import type { LeaderboardData } from '../../types/leaderboard';

interface HouseLegendProps {
    data: LeaderboardData[];
}

export const HouseLegend: React.FC<HouseLegendProps> = ({ data }) => {
    return (
        <div className="flex items-center flex-wrap gap-1 sm:gap-2 text-xs sm:text-sm text-gray-600">
            {data.map((entry) => (
                <div
                    key={`legend-${entry.category}`}
                    className="flex items-center border p-[3px] sm:p-[5px] rounded-lg"
                >
                    <span
                        className="w-2 h-2 sm:w-3 sm:h-3 rounded-sm mr-1 sm:mr-1.5"
                        style={{ backgroundColor: entry.color }}
                    />
                    <span className="text-xs sm:text-sm">{entry.fullName}</span>
                    <span className="mx-1 sm:mx-2 text-gray-400">•</span>
                </div>
            ))}
        </div>
    );
};