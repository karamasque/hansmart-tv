import { scrapeForumServers } from './forum-scraper';
import * as fs from 'fs';
import * as path from 'path';

interface AutoIptvPreset {
    id: string;
    title: string;
    badge: string;
    provider: string;
    url: string;
    username?: string;
    password?: string;
    description: string;
    expiry?: string;
    statusText?: string;
    m3uItems?: Array<Record<string, unknown>>;
}

const MAX_PER_SERVER = 50;

const TURKISH_CHANNELS: AutoIptvPreset[] = [
    {
        id: 'local_trt1',
        title: '🇹🇷 TRT 1 HD',
        badge: 'M3U · Canlı',
        provider: 'm3u',
        url: 'https://tv-trt1.medya.trt.com.tr/master.m3u8',
        description: 'TRT 1 Ulusal HD Canlı Yayın (Kesintisiz)',
        expiry: 'Süresiz',
        statusText: '🟢 7/24 Aktif',
        m3uItems: [{ name: 'TRT 1 HD', url: 'https://tv-trt1.medya.trt.com.tr/master.m3u8' }],
    },
    {
        id: 'local_trtsporyildiz',
        title: '⚽ TRT Spor HD',
        badge: 'M3U · Canlı',
        provider: 'm3u',
        url: 'https://tv-trtsporyildiz.medya.trt.com.tr/master.m3u8',
        description: 'TRT Spor Yıldız HD Canlı Yayın',
        expiry: 'Süresiz',
        statusText: '🟢 7/24 Aktif',
        m3uItems: [{ name: 'TRT Spor HD', url: 'https://tv-trtsporyildiz.medya.trt.com.tr/master.m3u8' }],
    },
    {
        id: 'local_aspor',
        title: '⚽ A Spor HD',
        badge: 'M3U · Canlı',
        provider: 'm3u',
        url: 'https://rnttwmjcin.turknet.ercdn.net/lcpmvefbyo/aspor/aspor.m3u8',
        description: 'A Spor HD Canlı Yayın',
        expiry: 'Süresiz',
        statusText: '🟢 7/24 Aktif',
        m3uItems: [{ name: 'A Spor HD', url: 'https://rnttwmjcin.turknet.ercdn.net/lcpmvefbyo/aspor/aspor.m3u8' }],
    },
    {
        id: 'local_ahaber',
        title: '📰 A Haber HD',
        badge: 'M3U · Canlı',
        provider: 'm3u',
        url: 'https://rnttwmjcin.turknet.ercdn.net/lcpmvefbyo/ahaber/ahaber.m3u8',
        description: 'A Haber HD Canlı Yayın',
        expiry: 'Süresiz',
        statusText: '🟢 7/24 Aktif',
        m3uItems: [{ name: 'A Haber HD', url: 'https://rnttwmjcin.turknet.ercdn.net/lcpmvefbyo/ahaber/ahaber.m3u8' }],
    },
];

async function run() {
    const allAccounts: Record<number, AutoIptvPreset[]> = {};
    for (let i = 1; i <= 8; i++) allAccounts[i] = [];
    allAccounts[1].push(...TURKISH_CHANNELS);

    const scraped = await scrapeForumServers([1, 2, 3, 4, 5, 6, 7, 8], 1, (p) => {
        console.log(`[Tarama] (${p.activeCount}/${p.totalCount}) ${p.message}`);
    });

    const activeScraped = scraped.filter((s) => s.status === 'Aktif');
    console.log(`Toplam ham: ${scraped.length}, Aktif: ${activeScraped.length}`);

    if (activeScraped.length < 10) {
        console.warn('Yeterli aktif hat bulunamadi (< 10), mevcut forum-accounts.json korunuyor.');
        return;
    }

    for (const item of activeScraped) {
        if (!item.serverHost || !item.username || !item.password) continue;
        const sId = item.serverId || 8;
        if (!allAccounts[sId]) allAccounts[sId] = [];
        if (allAccounts[sId].length >= MAX_PER_SERVER) continue;

        const safeHost = item.serverHost.replace(/[^a-zA-Z0-9]/g, '');
        const preset: AutoIptvPreset = {
            id: `forum_s${sId}_${item.username}_${safeHost}`.toLowerCase(),
            title: `⚡ ${item.serverName} (${item.username})`,
            badge: 'XTREAM · Doğrulandı',
            provider: 'xtream',
            url: item.serverHost,
            username: item.username,
            password: item.password,
            description: `${item.serverName} aktif IPTV yayın hattı. Kota: (${item.activeCons || '0'}/${item.maxConn || '1'}). Bitiş: ${item.expiry || '-'}`,
            expiry: item.expiry || 'Aktif',
            statusText: `🟢 Aktif (${item.activeCons || '0'}/${item.maxConn || '1'})`,
        };

        if (!allAccounts[sId].some((p) => p.url === preset.url && p.username === preset.username)) {
            allAccounts[sId].push(preset);
        }
    }

    const jsonPath = path.join(__dirname, '..', 'forum-accounts.json');
    fs.writeFileSync(jsonPath, JSON.stringify(allAccounts, null, 2), 'utf8');
    console.log(`Guncellendi: ${jsonPath}`);
}

run().catch((err) => {
    console.error('Tarama hatasi:', err);
    process.exit(1);
});
