import { URL } from 'node:url';

// Allow self-signed and irregular SSL certs used by IPTV providers and forum hosts
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
process.env['UV_THREADPOOL_SIZE'] = '64';

export interface ForumServerMeta {
    id: number;
    name: string;
    shortName: string;
    urls: string[];
}

export interface VeloceScrapedAccount {
    id: string;
    serverId: number;
    serverTitle: string;
    type: 'stalker' | 'xtream' | 'url';
    title: string;
    serverHost: string;
    serverName: string;
    serverUrl?: string;
    portalUrl?: string;
    username?: string;
    password?: string;
    macAddress?: string;
    url?: string;
    status: 'Aktif' | 'Süresi Dolmuş' | 'Pasif';
    expiry?: string;
    expTimestamp?: number;
    maxConn?: string;
    activeCons?: string;
    sourcePath: string;
}

export interface ForumProgressData {
    activeCount: number;
    totalCount: number;
    message: string;
    stage?: 'login' | 'fetching' | 'validating' | 'done';
}

export type ForumProgressCallback = (data: ForumProgressData) => void;

// Desteklenen 8 Forum Sunucusu (ForumScraperPro ile %100 aynı)
export const FORUM_SERVERS: ForumServerMeta[] = [
    {
        id: 1,
        name: 'Sunucu 1',
        shortName: 'Sunucu 1',
        urls: [
            'https://forumsitesi.com.tr/threads/byxm-premium-uyelere-ozel-iptv-m3u-panel-linkleri-2026.1285769/',
            'https://forumsitesi.com.tr/threads/byxm-herkese-acik-iptv-m3u-panel-linkleri-2026.1285748/',
        ],
    },
    {
        id: 2,
        name: 'Sunucu 2',
        shortName: 'Sunucu 2',
        urls: [
            'https://forumsitesi.com.tr/threads/2026-premium-paylasimlar.1286338/',
        ],
    },
    {
        id: 3,
        name: 'Sunucu 3',
        shortName: 'Sunucu 3',
        urls: [
            'https://forumsitesi.com.tr/threads/atmaca-premium-linkleri.1286421/',
            'https://forumsitesi.com.tr/threads/atmaca-iptv-linkleri.1208873/',
        ],
    },
    {
        id: 4,
        name: 'Sunucu 4',
        shortName: 'Sunucu 4',
        urls: [
            'https://forumsitesi.com.tr/threads/abidin-002.1284212/',
        ],
    },
    {
        id: 5,
        name: 'Sunucu 5',
        shortName: 'Sunucu 5',
        urls: [
            'https://forumsitesi.com.tr/threads/cihat60-m3u-paylasimlari.1286601/',
            'https://forumsitesi.com.tr/threads/pino-m3u-stb-paylasimlari.1208518/',
        ],
    },
    {
        id: 6,
        name: 'Sunucu 6',
        shortName: 'Sunucu 6',
        urls: [
            'https://forumsitesi.com.tr/threads/2025-2026-iptv-paylasimlari.1208514/',
        ],
    },
    {
        id: 7,
        name: 'Sunucu 7',
        shortName: 'Sunucu 7',
        urls: [
            'https://forumsitesi.com.tr/threads/erdal-52-iptv-paylasimi.1282569/',
        ],
    },
    {
        id: 8,
        name: 'Sunucu 8',
        shortName: 'Sunucu 8',
        urls: [
            'https://forumsitesi.com.tr/threads/atmaca-iptv-linkleri.1208873/',
            'https://forumsitesi.com.tr/threads/cihat60-m3u-paylasimlari.1286601/',
        ],
    },
];

const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function normalizeHost(rawHost: string): string {
    let trimmed = rawHost.trim().replace(/\/+$/, '');
    if (trimmed.includes('>')) trimmed = trimmed.split('>').pop()?.trim() || trimmed;
    if (trimmed.includes('"')) trimmed = trimmed.split('"').pop()?.trim() || trimmed;
    if (trimmed.includes("'")) trimmed = trimmed.split("'").pop()?.trim() || trimmed;

    const m = trimmed.match(/https?:\/\/[^\s/:]+:\d+/i);
    if (m) return m[0];
    const mNoPort = trimmed.match(/https?:\/\/[^\s/:]+/i);
    if (mNoPort) return mNoPort[0];

    if (!trimmed.toLowerCase().startsWith('http://') && !trimmed.toLowerCase().startsWith('https://')) {
        trimmed = `http://${trimmed}`;
    }
    return trimmed;
}

function isValidAccount(host: string, u: string, p: string): boolean {
    if (!host || !u || !p) return false;
    if (u.length < 2 || u.length > 64 || p.length < 2 || p.length > 64) return false;
    if (u.startsWith('target=') || p.startsWith('target=')) return false;
    if (u.startsWith('href=') || p.startsWith('href=')) return false;
    if (/[<>"']/.test(u) || /[<>"']/.test(p)) return false;

    const hLower = host.toLowerCase();
    const badList = ['forumsitesi.com.tr', 'uyduportal.com', 'google', 'yandex', 'github', 'facebook', 't.me', 'telegram'];
    if (badList.some((b) => hLower.includes(b))) return false;

    return true;
}

function decodeHtmlEntities(str: string): string {
    return str
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');
}

function parseXtreamUrl(rawUrl: string): { host: string; username: string; password: string } | null {
    try {
        const unescaped = decodeHtmlEntities(rawUrl.trim());
        if (unescaped.length < 10) return null;
        const lower = unescaped.toLowerCase();

        // 1. Query format: /get.php, /player_api.php, /xmltv.php
        for (const kw of ['/get.php', '/player_api.php', '/xmltv.php']) {
            const idx = lower.indexOf(kw);
            if (idx > 0) {
                const host = normalizeHost(unescaped.substring(0, idx));
                const uMatch = unescaped.match(/[?&](?:username|user|auth)=([^&#\s"']+)/i);
                const pMatch = unescaped.match(/[?&](?:password|pass)=([^&#\s"']+)/i);
                if (uMatch && pMatch) {
                    const u = decodeURIComponent(uMatch[1].trim());
                    const p = decodeURIComponent(pMatch[1].trim());
                    if (isValidAccount(host, u, p)) {
                        return { host, username: u, password: p };
                    }
                }
            }
        }

        // 2. Path format: /live/, /movie/, /series/, /play/
        for (const kw of ['/live/', '/movie/', '/series/', '/play/']) {
            const idx = lower.indexOf(kw);
            if (idx > 0) {
                const host = normalizeHost(unescaped.substring(0, idx));
                const rest = unescaped.substring(idx + kw.length);
                const parts = rest.split('/').filter((x) => x.trim().length > 0);
                if (parts.length >= 2) {
                    const u = decodeURIComponent(parts[0].trim());
                    let p = parts[1].trim();
                    if (p.includes('?')) p = p.split('?')[0];
                    if (p.includes('.')) p = p.split('.')[0];
                    p = decodeURIComponent(p);
                    if (isValidAccount(host, u, p)) {
                        return { host, username: u, password: p };
                    }
                }
            }
        }

        // 3. Plain line: http://host:port user pass
        const lineMatch = unescaped.match(/^(https?:\/\/[^\s/:,]+:\d+)[/\s,;|]+([^\s:,;|"']+)[\s:,;|]+([^\s:,;|"']+)$/);
        if (lineMatch) {
            const host = normalizeHost(lineMatch[1]);
            const u = decodeURIComponent(lineMatch[2].trim());
            const p = decodeURIComponent(lineMatch[3].trim());
            if (isValidAccount(host, u, p)) {
                return { host, username: u, password: p };
            }
        }
    } catch {}
    return null;
}

function parsePostContent(
    postHtml: string,
    serverId: number,
    serverTitle: string,
    sourcePath: string
): VeloceScrapedAccount[] {
    const list: VeloceScrapedAccount[] = [];
    const seen = new Set<string>();

    const addOne = (host: string, u: string, p: string) => {
        const key = `${host}_${u}_${p}`;
        if (!seen.has(key)) {
            seen.add(key);
            let sName = host;
            try {
                const parsed = new URL(host);
                sName = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
            } catch {}

            list.push({
                id: `scraped_${serverId}_${list.length + 1}_${Math.random().toString(36).substr(2, 6)}`,
                serverId,
                serverTitle,
                type: 'xtream',
                title: `⚡ ${sName} (${u})`,
                serverHost: host,
                serverName: sName,
                serverUrl: host,
                username: u,
                password: p,
                url: `${host}/get.php?username=${encodeURIComponent(u)}&password=${encodeURIComponent(p)}&type=m3u_plus`,
                status: 'Pasif', // Başlangıçta pasif/test edilmemiş, doğrulama sonucunda aktif olacak
                sourcePath,
            });
        }
    };

    // 1. Href'ler
    const hrefMatches = postHtml.matchAll(/href="([^"]+)"/gi);
    for (const m of hrefMatches) {
        const parsed = parseXtreamUrl(m[1]);
        if (parsed) addOne(parsed.host, parsed.username, parsed.password);
    }

    // 2. Temiz Metin
    let cleanText = postHtml.replace(/<(?:br|\/p|\/div|\/tr|\/li)[^>]*>/gi, '\n');
    cleanText = cleanText.replace(/<[^>]+>/g, ' ');
    cleanText = decodeHtmlEntities(cleanText);

    // 3. Çok satırlı Bloklar: Host: ... User: ... Pass: ...
    const blockRegex =
        /(?:PANEL\s*ADI|Host|Url|Real|Sunucu)[\s:►▶★_]*\s*(https?:\/\/[^\s/:]+:\d+).*?(?:User|Kullanıcı|Kullanici|KULANICI_ADI|KULLANICI)[\s:►▶★_]*\s*([a-zA-Z0-9_.@\-]+).*?(?:Pass|Şifre|Sifre|SIFRE)[\s:►▶★_]*\s*([a-zA-Z0-9_.@\-]+)/gis;
    for (const m of cleanText.matchAll(blockRegex)) {
        const host = normalizeHost(m[1]);
        const u = m[2].trim();
        const p = m[3].trim();
        if (isValidAccount(host, u, p)) {
            addOne(host, u, p);
        }
    }

    // 4. Satır satır arama
    const lines = cleanText.split('\n');
    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (trimmed.length < 10) continue;
        const parsed = parseXtreamUrl(trimmed);
        if (parsed) addOne(parsed.host, parsed.username, parsed.password);
    }

    return list;
}

// Xtream API ile tek hesabı canlı doğrula (Yüksek Hızlı & Akıllı Fallback)
async function verifySingleAccount(
    acc: VeloceScrapedAccount,
    cancelSignal?: AbortSignal
): Promise<VeloceScrapedAccount> {
    if (cancelSignal?.aborted) return acc;
    const apiUrl = `${acc.serverHost}/player_api.php?username=${encodeURIComponent(acc.username || '')}&password=${encodeURIComponent(acc.password || '')}`;
    let isHostReachable = false;

    // 1. Önce player_api.php üzerinden detaylı bilgi çekmeyi dene (2500ms)
    try {
        const timeoutSignal = AbortSignal.timeout(2500);
        const signal = cancelSignal
            ? AbortSignal.any([timeoutSignal, cancelSignal])
            : timeoutSignal;

        const res = await fetch(apiUrl, {
            headers: {
                'User-Agent': USER_AGENT,
                Accept: '*/*',
            },
            signal,
        });
        isHostReachable = true;

        if (res.ok) {
            const body = await res.text();
            try {
                const data = JSON.parse(body);
                const uinfo = data.user_info || {};
                const isAuth = uinfo.auth === 1 || uinfo.auth === '1' || uinfo.auth === true;
                const isAuthFailed = uinfo.auth === 0 || uinfo.auth === '0' || uinfo.auth === false;
                const rawSt = String(uinfo.status || '').trim().toLowerCase();
                const rawExp = uinfo.exp_date;
                let isExpired = false;
                let expDateStr = '-';
                let expTs = 0;

                if (rawExp) {
                    const num = Number(rawExp);
                    if (!isNaN(num) && num > 0) {
                        expTs = num;
                        const dt = new Date(num * 1000);
                        expDateStr = dt.toISOString().split('T')[0];
                        if (dt.getTime() < Date.now()) {
                            isExpired = true;
                        }
                    } else if (rawExp === 'null' || rawExp === '0') {
                        expDateStr = 'Limitsiz';
                    } else {
                        expDateStr = String(rawExp);
                    }
                }

                if (isExpired || rawSt === 'expired') {
                    acc.status = 'Süresi Dolmuş';
                    acc.expiry = expDateStr;
                    acc.expTimestamp = expTs;
                    acc.maxConn = String(uinfo.max_connections || '1');
                    acc.activeCons = String(uinfo.active_cons || '0');
                    return acc;
                }

                if (rawSt === 'banned' || rawSt === 'disabled' || isAuthFailed) {
                    acc.status = 'Pasif';
                    acc.expiry = expDateStr;
                    acc.maxConn = String(uinfo.max_connections || '1');
                    acc.activeCons = String(uinfo.active_cons || '0');
                    return acc;
                }

                if (isAuth || rawSt === 'active' || rawSt === 'enabled' || rawSt === 'trial' || data.server_info) {
                    acc.status = 'Aktif';
                    acc.expiry = expDateStr;
                    acc.expTimestamp = expTs;
                    acc.maxConn = String(uinfo.max_connections || '1');
                    acc.activeCons = String(uinfo.active_cons || '0');
                    return acc;
                }
            } catch {
                if (body.includes('user_info') || body.includes('server_info') || body.includes('#EXTM3U')) {
                    acc.status = 'Aktif';
                    return acc;
                }
            }
        }
    } catch {
        // Ağ / DNS hatası veya zaman aşımı: Sunucu kapalı olduğu için get.php denemesi atlanır.
    }

    // 2. Yalnızca sunucu ayaktaysa (isHostReachable) ama API yanıt vermediyse:
    // Doğrudan get.php üzerinden M3U listesini GET ile test et (2500ms)
    if (isHostReachable) {
        try {
            const m3uUrl = `${acc.serverHost}/get.php?username=${encodeURIComponent(acc.username || '')}&password=${encodeURIComponent(acc.password || '')}&type=m3u_plus`;
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2500);

            const getRes = await fetch(m3uUrl, {
                method: 'GET',
                headers: {
                    'User-Agent': USER_AGENT,
                    'Range': 'bytes=0-1024',
                    Accept: '*/*',
                },
                signal: controller.signal,
            });
            clearTimeout(timeoutId);

            if (getRes.ok || getRes.status === 206 || getRes.status === 302) {
                const chunk = (await getRes.text()).toLowerCase();
                const isAuthError =
                    chunk.includes('auth failed') ||
                    chunk.includes('user/password incorrect') ||
                    chunk.includes('disabled') ||
                    chunk.includes('banned');

                if (!isAuthError) {
                    acc.status = 'Aktif';
                    return acc;
                }
            }
        } catch {}
    }

    acc.status = 'Pasif';
    return acc;
}

class SimpleCookieJar {
    private cookies = new Map<string, string>();

    addFromHeaders(headers: Headers): void {
        let setCookies: string[] = [];
        if (typeof (headers as any).getSetCookie === 'function') {
            setCookies = (headers as any).getSetCookie();
        } else {
            const raw = headers.get('set-cookie');
            if (raw) setCookies = [raw];
        }

        for (const str of setCookies) {
            const parts = str.split(';');
            const cookieKeyVal = parts[0];
            const eqIdx = cookieKeyVal.indexOf('=');
            if (eqIdx > 0) {
                const name = cookieKeyVal.substring(0, eqIdx).trim();
                const val = cookieKeyVal.substring(eqIdx + 1).trim();
                this.cookies.set(name, val);
            }
        }
    }

    toHeader(): string {
        return Array.from(this.cookies.entries())
            .map(([k, v]) => `${k}=${v}`)
            .join('; ');
    }
}

let activeScanAbortController: AbortController | null = null;
let currentScanSessionId = 0;

export function cancelActiveForumScan(): boolean {
    if (activeScanAbortController) {
        try {
            activeScanAbortController.abort();
        } catch {}
        activeScanAbortController = null;
        return true;
    }
    return false;
}

export async function scrapeForumServers(
    serverIds: number[] = [1, 2, 3, 4, 5, 6, 7, 8],
    depthPages = 1,
    onProgress?: ForumProgressCallback
): Promise<VeloceScrapedAccount[]> {
    // Önceki tarama varsa hemen iptal et
    cancelActiveForumScan();

    const abortController = new AbortController();
    activeScanAbortController = abortController;
    const cancelSignal = abortController.signal;
    const sessionId = ++currentScanSessionId;

    const isCancelled = () =>
        cancelSignal.aborted || sessionId !== currentScanSessionId;

    const safeProgress: ForumProgressCallback = (data) => {
        if (!isCancelled()) {
            onProgress?.(data);
        }
    };

    const rawCandidates: VeloceScrapedAccount[] = [];
    const seen = new Set<string>();
    const cookieJar = new SimpleCookieJar();

    safeProgress({
        activeCount: 0,
        totalCount: 0,
        message: '🔑 Güvenli bağlantı kuruluyor...',
        stage: 'login',
    });

    // 1. Session Login (mR.Gentleman / Nes13579)
    try {
        if (!isCancelled()) {
            const loginPageRes = await fetch('https://forumsitesi.com.tr/login/', {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8',
                },
                signal: AbortSignal.any([cancelSignal, AbortSignal.timeout(10000)]),
            });
            cookieJar.addFromHeaders(loginPageRes.headers);

            const loginHtml = await loginPageRes.text();
            const tokenMatch =
                loginHtml.match(/data-csrf="([^"]+)"/) ||
                loginHtml.match(/name="_token"\s*value="([^"]+)"/) ||
                loginHtml.match(/name="_xfToken"\s*value="([^"]+)"/);
            const token = tokenMatch ? tokenMatch[1] : '';

            if (token && !isCancelled()) {
                const body = new URLSearchParams({
                    login: 'mR.Gentleman',
                    password: 'Nes13579',
                    _token: token,
                    _xfToken: token,
                    remember: '1',
                    _redirect: 'https://forumsitesi.com.tr/',
                    _xfRedirect: 'https://forumsitesi.com.tr/',
                    _xfResponseType: 'json',
                });

                const postRes = await fetch('https://forumsitesi.com.tr/login/login', {
                    method: 'POST',
                    headers: {
                        'User-Agent': USER_AGENT,
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'X-Requested-With': 'XMLHttpRequest',
                        Referer: 'https://forumsitesi.com.tr/login/',
                        Origin: 'https://forumsitesi.com.tr',
                        Cookie: cookieJar.toHeader(),
                    },
                    body: body.toString(),
                    redirect: 'manual',
                    signal: AbortSignal.any([cancelSignal, AbortSignal.timeout(12000)]),
                });

                cookieJar.addFromHeaders(postRes.headers);
            }
        }
    } catch (e) {
        if (!isCancelled()) {
            console.warn('Forum login notice:', e);
        }
    }

    if (isCancelled()) {
        safeProgress({
            activeCount: 0,
            totalCount: 0,
            message: '⛔ Tarama durduruldu.',
            stage: 'done',
        });
        return [];
    }

    // 2. Seçilen Sunucuların Konularının Son Sayfalarını Çek
    const targets = FORUM_SERVERS.filter((s) => serverIds.includes(s.id));
    safeProgress({
        activeCount: 0,
        totalCount: 0,
        message: '📑 Güncel yayın havuzu taranıyor...',
        stage: 'fetching',
    });

    for (const server of targets) {
        if (isCancelled()) break;
        for (const threadUrl of server.urls) {
            if (isCancelled()) break;
            try {
                const baseUri = threadUrl.split('/page-')[0].replace(/\/+$/, '') + '/';
                let lastPage = 1;

                // Konu ana sayfasını çek ve en büyük sayfa numarasını tespit et
                try {
                    const threadRes = await fetch(threadUrl, {
                        headers: {
                            'User-Agent': USER_AGENT,
                            Cookie: cookieJar.toHeader(),
                        },
                        signal: AbortSignal.any([cancelSignal, AbortSignal.timeout(10000)]),
                    });
                    if (threadRes.ok) {
                        const threadHtml = await threadRes.text();
                        const pMatches = Array.from(threadHtml.matchAll(/page-(\d+)/g))
                            .map((m) => parseInt(m[1], 10))
                            .filter((n) => !isNaN(n) && n > 0);
                        if (pMatches.length > 0) {
                            lastPage = Math.max(...pMatches);
                        }
                    }
                } catch {}

                if (isCancelled()) break;

                // Kullanıcının kuralı: Sadece son sayfaları çek!
                const startPage = Math.max(1, lastPage - depthPages + 1);
                const pagesToFetch: string[] = [];
                for (let pNum = lastPage; pNum >= startPage; pNum--) {
                    const pUrl = pNum > 1 ? `${baseUri}page-${pNum}` : baseUri;
                    if (!pagesToFetch.includes(pUrl)) pagesToFetch.push(pUrl);
                }

                // Sayfaları paralel ayrıştır
                safeProgress({
                    activeCount: 0,
                    totalCount: rawCandidates.length,
                    message: `🔍 ${server.shortName} güncel sayfaları taranıyor...`,
                    stage: 'fetching',
                });

                const pageFetchPromises = pagesToFetch.map(async (pUrl) => {
                    if (isCancelled()) return [];
                    try {
                        const pageRes = await fetch(pUrl, {
                            headers: {
                                'User-Agent': USER_AGENT,
                                Cookie: cookieJar.toHeader(),
                            },
                            signal: AbortSignal.any([cancelSignal, AbortSignal.timeout(8000)]),
                        });
                        if (pageRes.ok) {
                            const html = await pageRes.text();
                            return parsePostContent(
                                html,
                                server.id,
                                server.name,
                                `${server.shortName}`
                            );
                        }
                    } catch (e) {
                        if (!isCancelled()) {
                            console.warn(`Error scraping page ${pUrl}:`, e);
                        }
                    }
                    return [];
                });

                const pageResults = await Promise.all(pageFetchPromises);
                if (isCancelled()) break;

                for (const found of pageResults) {
                    for (const item of found) {
                        const key = `${item.serverHost}_${item.username}_${item.password}`;
                        if (!seen.has(key)) {
                            seen.add(key);
                            rawCandidates.push(item);
                        }
                    }
                }
            } catch (e) {
                if (!isCancelled()) {
                    console.warn(`Error scraping server ${server.id}:`, e);
                }
            }
        }
    }

    if (isCancelled()) {
        safeProgress({
            activeCount: 0,
            totalCount: 0,
            message: '⛔ Tarama durduruldu.',
            stage: 'done',
        });
        return [];
    }

    const totalFound = rawCandidates.length;
    if (totalFound === 0) {
        safeProgress({
            activeCount: 0,
            totalCount: 0,
            message: '❌ Seçilen sunucularda aktif IPTV hesabı bulunamadı.',
            stage: 'done',
        });
        return [];
    }

    // 3. Çoklu İş Parçacıklı Otomatik Doğrulama (25 Eşzamanlı Yüksek Hızlı İşçi)
    safeProgress({
        activeCount: 0,
        totalCount: totalFound,
        message: `⚡ ${totalFound} hesap tespit edildi! Yüksek hızlı doğrulama başlatılıyor: ( 0 / ${totalFound} )...`,
        stage: 'validating',
    });

    const validatedResults: VeloceScrapedAccount[] = [];
    let currentActiveCount = 0;
    let completedCount = 0;

    // 25'erli optimize edilmiş eşzamanlı parçalar
    const CONCURRENCY = 25;
    for (let i = 0; i < rawCandidates.length; i += CONCURRENCY) {
        if (isCancelled()) {
            safeProgress({
                activeCount: currentActiveCount,
                totalCount: totalFound,
                message: '⛔ Tarama kullanıcı tarafından durduruldu.',
                stage: 'done',
            });
            break;
        }

        const batch = rawCandidates.slice(i, i + CONCURRENCY);
        const verifiedBatch = await Promise.all(
            batch.map((acc) => verifySingleAccount(acc, cancelSignal))
        );

        if (isCancelled()) break;

        for (const tested of verifiedBatch) {
            completedCount++;
            if (tested.status === 'Aktif') {
                currentActiveCount++;
            }
            validatedResults.push(tested);
        }

        safeProgress({
            activeCount: currentActiveCount,
            totalCount: totalFound,
            message: `⚡ Doğrulanıyor: ( ${currentActiveCount} / ${totalFound} ) aktif • [${completedCount}/${totalFound} incelendi]`,
            stage: 'validating',
        });
    }

    // Akıllı Sıralama
    validatedResults.sort((a, b) => {
        const score = (item: VeloceScrapedAccount) => {
            if (item.status === 'Aktif') {
                return 10_000_000_000 + (item.expTimestamp || 0);
            }
            if (item.status === 'Süresi Dolmuş') {
                return 1_000_000_000 + (item.expTimestamp || 0);
            }
            return 0;
        };
        return score(b) - score(a);
    });

    if (activeScanAbortController === abortController) {
        activeScanAbortController = null;
    }

    if (!isCancelled()) {
        safeProgress({
            activeCount: currentActiveCount,
            totalCount: totalFound,
            message: `✅ Tamamlandı! Toplam ${totalFound} hesap • Aktif: ( ${currentActiveCount} / ${totalFound} )`,
            stage: 'done',
        });
    }

    return validatedResults;
}
