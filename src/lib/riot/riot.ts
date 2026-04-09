/**
 * Riot Games API client — server-only.
 * https://developer.riotgames.com/apis
 *
 * Routing:
 *   Account / Valorant: https://americas.api.riotgames.com
 *   LoL / TFT (LAS):   https://la2.api.riotgames.com
 */

// ─── Base fetch ───────────────────────────────────────────────────────────────

const AMERICAS = 'https://americas.api.riotgames.com';
const LA1 = 'https://la2.api.riotgames.com';

function getKey(): string {
  return process.env.RIOT_API_KEY ?? '';
}

async function riotFetch<T>(base: string, path: string, attempt = 1): Promise<T> {
  const key = getKey();
  if (!key) throw new RiotError('RIOT_API_KEY is not configured', 'NO_KEY');

  const res = await fetch(`${base}${path}`, {
    headers: { 'X-Riot-Token': key },
    next: { revalidate: 0 },
  });

  if (res.status === 429 && attempt <= 3) {
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    return riotFetch<T>(base, path, attempt + 1);
  }

  if (!res.ok) {
    const code =
      res.status === 403 ? 'KEY_EXPIRED' : res.status === 404 ? 'NOT_FOUND' : 'UPSTREAM_ERROR';
    const message =
      res.status === 403
        ? 'Riot API key expirada, regenerala en developer.riotgames.com'
        : res.status === 404
          ? 'Cuenta no encontrada'
          : `Riot API error ${res.status}`;
    throw new RiotError(message, code);
  }

  return res.json() as Promise<T>;
}

// ─── Error ────────────────────────────────────────────────────────────────────

export class RiotError extends Error {
  constructor(
    message: string,
    public readonly code: 'NO_KEY' | 'KEY_EXPIRED' | 'NOT_FOUND' | 'UPSTREAM_ERROR',
  ) {
    super(message);
    this.name = 'RiotError';
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type RiotAccount = {
  puuid: string;
  gameName: string;
  tagLine: string;
};

export type LolSummoner = {
  id: string; // summonerId
  accountId: string;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
  name: string;
};

export type LolRankedEntry = {
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

export type LolChampionMastery = {
  championId: number;
  championLevel: number;
  championPoints: number;
};

export type ValMatchList = {
  puuid: string;
  history: Array<{ matchId: string; gameStartTimeMillis: number; queueId: string }>;
};

export type TftSummoner = {
  id: string;
  puuid: string;
  profileIconId: number;
  summonerLevel: number;
  name: string;
};

export type TftRankedEntry = {
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

export type TftChampionMastery = {
  championId: number; // numeric unit id for TFT
  championLevel: number;
  championPoints: number;
};

// ─── Account ──────────────────────────────────────────────────────────────────

export async function getAccountByRiotId(gameName: string, tagLine: string): Promise<RiotAccount> {
  return riotFetch<RiotAccount>(
    AMERICAS,
    `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
  );
}

// ─── League of Legends ────────────────────────────────────────────────────────

export async function getLolSummoner(puuid: string): Promise<LolSummoner> {
  return riotFetch<LolSummoner>(LA1, `/lol/summoner/v4/summoners/by-puuid/${puuid}`);
}

export async function getLolRanked(summonerId: string): Promise<LolRankedEntry | null> {
  const entries = await riotFetch<LolRankedEntry[]>(
    LA1,
    `/lol/league/v4/entries/by-summoner/${summonerId}`,
  );
  return entries.find((e) => e.queueType === 'RANKED_SOLO_5x5') ?? null;
}

export async function getLolRankedAll(
  summonerId: string,
): Promise<{ solo: LolRankedEntry | null; flex: LolRankedEntry | null }> {
  const entries = await riotFetch<LolRankedEntry[]>(
    LA1,
    `/lol/league/v4/entries/by-summoner/${summonerId}`,
  );
  return {
    solo: entries.find((e) => e.queueType === 'RANKED_SOLO_5x5') ?? null,
    flex: entries.find((e) => e.queueType === 'RANKED_FLEX_SR') ?? null,
  };
}

export async function getLolChampionMastery(
  puuid: string,
  count = 10,
): Promise<LolChampionMastery[]> {
  return riotFetch<LolChampionMastery[]>(
    LA1,
    `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=${count}`,
  );
}

export async function getLolMatchIds(puuid: string, count = 20): Promise<string[]> {
  return riotFetch<string[]>(
    AMERICAS,
    `/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`,
  );
}

type LolMatchParticipant = {
  puuid: string;
  riotIdGameName: string;
  summonerName: string;
  championName: string;
  championId: number;
  teamId: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  totalDamageDealtToChampions: number;
  totalDamageTaken: number;
  goldEarned: number;
  wardsPlaced: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
};

type LolMatchTeam = {
  teamId: number;
  objectives: {
    baron: { kills: number };
    dragon: { kills: number };
    tower: { kills: number };
    riftHerald: { kills: number };
  };
};

export type LolMatchResponse = {
  metadata: { matchId: string };
  info: {
    gameMode: string;
    gameDuration: number;
    gameStartTimestamp: number;
    gameCreation: number;
    queueId: number;
    participants: LolMatchParticipant[];
    teams: LolMatchTeam[];
  };
};

export async function getLolMatch(matchId: string): Promise<LolMatchResponse | null> {
  const key = getKey();
  if (!key) return null;
  try {
    const res = await fetch(`${AMERICAS}/lol/match/v5/matches/${matchId}`, {
      headers: { 'X-Riot-Token': key },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as LolMatchResponse;
  } catch {
    return null;
  }
}

// ─── Valorant ─────────────────────────────────────────────────────────────────

export async function getValMatchList(puuid: string): Promise<ValMatchList> {
  return riotFetch<ValMatchList>(AMERICAS, `/val/match/v1/matchlists/by-puuid/${puuid}`);
}

// ─── TFT ──────────────────────────────────────────────────────────────────────

export async function getTftSummoner(puuid: string): Promise<TftSummoner> {
  return riotFetch<TftSummoner>(LA1, `/tft/summoner/v1/summoners/by-puuid/${puuid}`);
}

export async function getTftRanked(summonerId: string): Promise<TftRankedEntry | null> {
  const entries = await riotFetch<TftRankedEntry[]>(
    LA1,
    `/tft/league/v1/entries/by-summoner/${summonerId}`,
  );
  return entries.find((e) => e.queueType === 'RANKED_TFT') ?? entries[0] ?? null;
}

export async function getTftChampionMastery(
  puuid: string,
  count = 10,
): Promise<TftChampionMastery[]> {
  return riotFetch<TftChampionMastery[]>(
    LA1,
    `/tft/champion-mastery/v1/champion-masteries/by-puuid/${puuid}/top?count=${count}`,
  );
}

// ─── Data Dragon (champion metadata) ─────────────────────────────────────────

const DDRAGON_VERSION = '14.8.1';
export const DDRAGON_BASE = `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}`;

type DdragonChampionEntry = {
  key: string; // numeric id as string
  name: string;
  image: { full: string };
};

type DdragonChampionList = {
  data: Record<string, DdragonChampionEntry>;
};

// In-memory cache: championId → { name, imgUrl }
const _championCache = new Map<number, { name: string; imgUrl: string }>();
let _championCacheLoaded = false;

export async function getChampionData(): Promise<Map<number, { name: string; imgUrl: string }>> {
  if (_championCacheLoaded) return _championCache;

  const res = await fetch(`${DDRAGON_BASE}/data/es_ES/champion.json`, {
    next: { revalidate: 86400 },
  });
  if (!res.ok) return _championCache;

  const json = (await res.json()) as DdragonChampionList;
  for (const entry of Object.values(json.data)) {
    const id = Number(entry.key);
    _championCache.set(id, {
      name: entry.name,
      imgUrl: `${DDRAGON_BASE}/img/champion/${entry.image.full}`,
    });
  }
  _championCacheLoaded = true;
  return _championCache;
}

/** Reset champion cache — for testing only. */
export function _resetChampionCacheForTesting(): void {
  _championCache.clear();
  _championCacheLoaded = false;
}
