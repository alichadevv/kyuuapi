
import fs from 'fs';
import path from 'path';

const dataDir = path.join(__dirname, '..', 'data');
const statsFile = path.join(dataDir, 'stats.json');

interface StatsData {
    totalPremium: number;
    todayPremium: number;
    lastDate: string;
}

interface StatsResult {
    total: number;
    today: number;
}

if (!fs.existsSync(dataDir)) {
    try {
        fs.mkdirSync(dataDir, { recursive: true });
    } catch (e) {
        console.error('Failed to create data directory:', e);
    }
}

function getTodayDateString(): string {
    const now = new Date();
    return now.toISOString().split('T')[0];
}

const defaultStats: StatsData = {
    totalPremium: 0,
    todayPremium: 0,
    lastDate: getTodayDateString()
};

function loadStats(): StatsData {
    try {
        if (fs.existsSync(statsFile)) {
            const raw = fs.readFileSync(statsFile, 'utf8');
            const data: StatsData = JSON.parse(raw);

            const today = getTodayDateString();

            if (data.lastDate !== today) {
                data.todayPremium = 0;
                data.lastDate = today;
                saveStats(data);
            }

            return data;
        }
    } catch (err) {
        console.error('Error reading stats.json, initializing defaults:', err);
    }

    saveStats(defaultStats);
    return { ...defaultStats };
}

function saveStats(statsObj: StatsData): void {
    try {
        fs.writeFileSync(statsFile, JSON.stringify(statsObj, null, 2), 'utf8');
    } catch (err) {
        console.error('Error writing stats.json:', err);
    }
}

function getStats(): StatsResult {
    const current = loadStats();

    return {
        total: current.totalPremium || 0,
        today: current.todayPremium || 0
    };
}

function incrementStats(): StatsResult {
    const current = loadStats();

    current.totalPremium = (current.totalPremium || 0) + 1;
    current.todayPremium = (current.todayPremium || 0) + 1;
    current.lastDate = getTodayDateString();

    saveStats(current);

    return {
        total: current.totalPremium,
        today: current.todayPremium
    };
}

export {
    getStats,
    incrementStats
};
