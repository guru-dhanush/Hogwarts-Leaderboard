// components/LeaderboardChart.tsx
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell, Tooltip } from 'recharts';
import type { LeaderboardData } from '../../types/leaderboard';
import { UI_CONSTANTS } from '../../lib/leaderboard/constant/leaderboard';
import { formatNumber, createGradientId } from '../../lib/leaderboard/utils';

interface LeaderboardChartProps {
    data: LeaderboardData[];
}

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-white border rounded-lg p-2 sm:p-3 shadow-lg">
                <p className="font-medium text-xs sm:text-sm text-gray-600 mb-1">
                    {data.fullName}
                </p>
                <div className="space-y-1">
                    <div className="flex justify-between gap-4">
                        <span className="text-xs sm:text-sm">Points</span>
                        <span className="font-medium text-xs sm:text-sm">
                            {formatNumber(data.total_points)}
                        </span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-xs sm:text-sm">Events</span>
                        <span className="font-medium text-xs sm:text-sm">
                            {formatNumber(data.event_count)}
                        </span>
                    </div>
                </div>
            </div>
        );
    }
    return null;
};

export const LeaderboardChart: React.FC<LeaderboardChartProps> = ({ data }) => {
    return (
        <div className="h-64 sm:h-80 lg:h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
                    barGap={4}
                >
                    <defs>
                        {data.map((entry) => (
                            <linearGradient
                                key={createGradientId(entry.category)}
                                id={createGradientId(entry.category)}
                                x1="0" y1="0" x2="0" y2="1"
                            >
                                <stop offset="5%" stopColor={entry.color} stopOpacity={0.9} />
                                <stop offset="95%" stopColor={entry.color} stopOpacity={0.3} />
                            </linearGradient>
                        ))}
                    </defs>
                    <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={true}
                        vertical={false}
                        stroke="#f0f0f0"
                    />
                    <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 10 }}
                    />
                    <YAxis
                        dataKey="fullName"
                        type="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#111827', fontSize: 12, fontWeight: 500 }}
                        width={80}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                        dataKey="total_points"
                        radius={[0, 4, 4, 0]}
                        isAnimationActive={true}
                        animationDuration={UI_CONSTANTS.animationDuration}
                    >
                        {data.map((entry) => (
                            <Cell
                                key={`cell-${entry.category}`}
                                fill={`url(#${createGradientId(entry.category)})`}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};