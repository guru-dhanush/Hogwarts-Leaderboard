export const HOUSE_COLORS = {
    'Gryff': '#dc2626',
    'Slyth': '#059669',
    'Raven': '#2563eb',
    'Huff': '#d97706',
} as const;

export const TIME_WINDOWS = {
    '1m': 'Last 1 Minute',
    '5m': 'Last 5 Minutes',
    '1h': 'Last Hour',
    '24h': 'Last 24 Hours',
    'all': 'All Time',
} as const;

export const SOCKET_CONFIG = {
    url: import.meta.env.VITE_WS_URL || 'http://localhost:3001',
    options: {
        transports: ['websocket', 'polling'],
        upgrade: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 20000,
    },
};

export const UI_CONSTANTS = {
    chartHeight: {
        mobile: 256, // h-64
        tablet: 320, // h-80
        desktop: 384, // h-96
    },
    animationDuration: 500,
} as const;