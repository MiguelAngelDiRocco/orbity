'use server';

import { db } from '@/lib/db';
import {
  getAccountByRiotId,
  getLolSummoner,
  getLolRankedAll,
  getLolChampionMastery,
  getLolMatchIds,
  getLolMatch,
  getTftSummoner,
  getTftRanked,
  getTftChampionMastery,
  getValMatchList,
  getChampionData,
  DDRAGON_BASE,
  RiotError,
} from '@/lib/riot/riot';

// ─── LoL match types (stored as JSON in recentMatchesJson) ───────────────────

export type MatchParticipant = {
  puuid: string;
  summonerName: string;
  championName: string;
  championImg: string;
  teamId: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  damageDealt: number;
  damageTaken: number;
  goldEarned: number;
  wardsPlaced: number;
  cs: number;
  items: number[];
};

export type MatchObjectives = {
  teamId: number;
  baronKills: number;
  dragonKills: number;
  towerKills: number;
  riftHeraldKills: number;
};

export type LoLMatchRecord = {
  matchId: string;
  win: boolean;
  championName: string;
  championImg: string;
  kills: number;
  deaths: number;
  assists: number;
  duration: number; // seconds
  gameMode: string;
  queueId: number;
  timestamp: number;
  gameCreation?: number;
  playerPuuid?: string;
  items?: number[]; // item0..item5 for the viewing player
  cs?: number;
  damageDealt?: number;
  participants?: MatchParticipant[];
  objectives?: MatchObjectives[];
};

// ─── Result types ─────────────────────────────────────────────────────────────

export type RiotConnectResult =
  | { success: true; gameName: string; tagLine: string; gamesFound: string[] }
  | { success: false; error: string };

export type RiotSyncResult =
  | { success: true; gamesFound: string[] }
  | { success: false; error: string };

export type RiotDisconnectResult = { success: true } | { success: false; error: string };

export type RiotStatsResult = {
  account: { gameName: string; tagLine: string; syncedAt: Date | null } | null;
  stats: Array<{
    game: string;
    summonerName: string | null;
    profileIconId: number | null;
    summonerLevel: number | null;
    rankedTier: string | null;
    rankedRank: string | null;
    rankedLP: number | null;
    rankedFlexTier: string | null;
    rankedFlexRank: string | null;
    rankedFlexLP: number | null;
    rankedFlexWins: number | null;
    rankedFlexLosses: number | null;
    wins: number | null;
    losses: number | null;
    syncedAt: Date;
    masteries: Array<{
      championId: number;
      championName: string;
      championImg: string | null;
      masteryLevel: number;
      masteryPoints: number;
    }>;
    recentMatches: LoLMatchRecord[];
  }>;
};

// ─── syncRiotData ─────────────────────────────────────────────────────────────

export async function syncRiotData(userId: string): Promise<RiotSyncResult> {
  const account = await db.riotAccount.findUnique({ where: { userId } });
  if (!account) return { success: false, error: 'No Riot account connected' };

  const { puuid } = account;
  const now = new Date();
  const gamesFound: string[] = [];

  // Resolve champion metadata for name + image lookups
  const championMap = await getChampionData().catch(
    () => new Map<number, { name: string; imgUrl: string }>(),
  );

  // ── LoL ──────────────────────────────────────────────────────────────────
  const lolResult = await (async () => {
    const summoner = await getLolSummoner(puuid);
    const { solo: ranked, flex: rankedFlex } = await getLolRankedAll(summoner.id).catch(() => ({
      solo: null,
      flex: null,
    }));
    const masteries = await getLolChampionMastery(puuid, 5).catch(() => []);
    return { summoner, ranked, rankedFlex, masteries };
  })().catch(() => null);

  if (lolResult) {
    const { summoner, ranked, rankedFlex, masteries } = lolResult;
    gamesFound.push('lol');

    // Fetch last 10 matches sequentially; failures are silently skipped
    const matchRecords: LoLMatchRecord[] = [];
    const matchIds = await getLolMatchIds(puuid, 10).catch(() => [] as string[]);
    for (const matchId of matchIds) {
      const match = await getLolMatch(matchId).catch(() => null);
      if (!match) continue;
      const p = match.info.participants.find((x) => x.puuid === puuid);
      if (!p) continue;
      const champ = championMap.get(p.championId);
      const allParticipants: MatchParticipant[] = match.info.participants.map((mp) => {
        const mpChamp = championMap.get(mp.championId);
        return {
          puuid: mp.puuid,
          summonerName: mp.riotIdGameName || mp.summonerName || 'Invocador',
          championName: mp.championName,
          championImg: mpChamp?.imgUrl ?? `${DDRAGON_BASE}/img/champion/${mp.championName}.png`,
          teamId: mp.teamId,
          win: mp.win,
          kills: mp.kills,
          deaths: mp.deaths,
          assists: mp.assists,
          damageDealt: mp.totalDamageDealtToChampions,
          damageTaken: mp.totalDamageTaken,
          goldEarned: mp.goldEarned,
          wardsPlaced: mp.wardsPlaced,
          cs: mp.totalMinionsKilled,
          items: [mp.item0, mp.item1, mp.item2, mp.item3, mp.item4, mp.item5],
        };
      });
      const objectives: MatchObjectives[] = match.info.teams.map((t) => ({
        teamId: t.teamId,
        baronKills: t.objectives.baron.kills,
        dragonKills: t.objectives.dragon.kills,
        towerKills: t.objectives.tower.kills,
        riftHeraldKills: t.objectives.riftHerald.kills,
      }));

      matchRecords.push({
        matchId,
        win: p.win,
        championName: p.championName,
        championImg: champ?.imgUrl ?? `${DDRAGON_BASE}/img/champion/${p.championName}.png`,
        kills: p.kills,
        deaths: p.deaths,
        assists: p.assists,
        duration: match.info.gameDuration,
        gameMode: match.info.gameMode,
        queueId: match.info.queueId,
        timestamp: match.info.gameStartTimestamp,
        gameCreation: match.info.gameCreation,
        playerPuuid: puuid,
        items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5],
        cs: p.totalMinionsKilled,
        damageDealt: p.totalDamageDealtToChampions,
        participants: allParticipants,
        objectives,
      });
    }

    const lolUpsertData = {
      summonerName: summoner.name,
      summonerId: summoner.id,
      profileIconId: summoner.profileIconId,
      summonerLevel: summoner.summonerLevel,
      rankedTier: ranked?.tier ?? null,
      rankedRank: ranked?.rank ?? null,
      rankedLP: ranked?.leaguePoints ?? null,
      wins: ranked?.wins ?? null,
      losses: ranked?.losses ?? null,
      rankedFlexTier: rankedFlex?.tier ?? null,
      rankedFlexRank: rankedFlex?.rank ?? null,
      rankedFlexLP: rankedFlex?.leaguePoints ?? null,
      rankedFlexWins: rankedFlex?.wins ?? null,
      rankedFlexLosses: rankedFlex?.losses ?? null,
      syncedAt: now,
      recentMatchesJson: matchRecords.length > 0 ? JSON.stringify(matchRecords) : null,
    };
    await db.riotGameStats.upsert({
      where: { userId_game: { userId, game: 'lol' } },
      create: { userId, game: 'lol', ...lolUpsertData },
      update: lolUpsertData,
    });

    // Upsert top 5 champion masteries
    await Promise.all(
      masteries.slice(0, 5).map((m) => {
        const champ = championMap.get(m.championId);
        return db.riotChampionMastery.upsert({
          where: { userId_game_championId: { userId, game: 'lol', championId: m.championId } },
          create: {
            userId,
            game: 'lol',
            championId: m.championId,
            championName: champ?.name ?? String(m.championId),
            championImg: champ?.imgUrl ?? null,
            masteryLevel: m.championLevel,
            masteryPoints: m.championPoints,
          },
          update: {
            championName: champ?.name ?? String(m.championId),
            championImg: champ?.imgUrl ?? null,
            masteryLevel: m.championLevel,
            masteryPoints: m.championPoints,
          },
        });
      }),
    );
  }

  // ── TFT ──────────────────────────────────────────────────────────────────
  const tftResult = await (async () => {
    const summoner = await getTftSummoner(puuid);
    const ranked = await getTftRanked(summoner.id).catch(() => null);
    const masteries = await getTftChampionMastery(puuid, 5).catch(() => []);
    return { summoner, ranked, masteries };
  })().catch(() => null);

  if (tftResult) {
    const { summoner, ranked, masteries } = tftResult;
    gamesFound.push('tft');

    await db.riotGameStats.upsert({
      where: { userId_game: { userId, game: 'tft' } },
      create: {
        userId,
        game: 'tft',
        summonerName: summoner.name,
        summonerId: summoner.id,
        profileIconId: summoner.profileIconId,
        summonerLevel: summoner.summonerLevel,
        rankedTier: ranked?.tier ?? null,
        rankedRank: ranked?.rank ?? null,
        rankedLP: ranked?.leaguePoints ?? null,
        wins: ranked?.wins ?? null,
        losses: ranked?.losses ?? null,
        syncedAt: now,
      },
      update: {
        summonerName: summoner.name,
        summonerId: summoner.id,
        profileIconId: summoner.profileIconId,
        summonerLevel: summoner.summonerLevel,
        rankedTier: ranked?.tier ?? null,
        rankedRank: ranked?.rank ?? null,
        rankedLP: ranked?.leaguePoints ?? null,
        wins: ranked?.wins ?? null,
        losses: ranked?.losses ?? null,
        syncedAt: now,
      },
    });

    // TFT champion mastery: unit IDs — no Data Dragon entry, use numeric ID as name fallback
    await Promise.all(
      masteries.slice(0, 5).map((m) => {
        const champ = championMap.get(m.championId);
        return db.riotChampionMastery.upsert({
          where: { userId_game_championId: { userId, game: 'tft', championId: m.championId } },
          create: {
            userId,
            game: 'tft',
            championId: m.championId,
            championName: champ?.name ?? `Unit ${m.championId}`,
            championImg: champ?.imgUrl ?? null,
            masteryLevel: m.championLevel,
            masteryPoints: m.championPoints,
          },
          update: {
            championName: champ?.name ?? `Unit ${m.championId}`,
            championImg: champ?.imgUrl ?? null,
            masteryLevel: m.championLevel,
            masteryPoints: m.championPoints,
          },
        });
      }),
    );
  }

  // ── Valorant ─────────────────────────────────────────────────────────────
  const valResult = await getValMatchList(puuid).catch(() => null);
  if (valResult) {
    gamesFound.push('valorant');
    await db.riotGameStats.upsert({
      where: { userId_game: { userId, game: 'valorant' } },
      create: { userId, game: 'valorant', syncedAt: now },
      update: { syncedAt: now },
    });
  }

  // Update syncedAt on the account record
  await db.riotAccount.update({ where: { userId }, data: { syncedAt: now } });

  return { success: true, gamesFound };
}

// ─── connectRiot ──────────────────────────────────────────────────────────────

export async function connectRiot(
  userId: string,
  gameName: string,
  tagLine: string,
): Promise<RiotConnectResult> {
  try {
    const account = await getAccountByRiotId(gameName, tagLine);

    await db.riotAccount.upsert({
      where: { userId },
      create: {
        userId,
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
      },
      update: {
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
        syncedAt: null,
      },
    });

    const syncResult = await syncRiotData(userId);
    const gamesFound = syncResult.success ? syncResult.gamesFound : [];

    return { success: true, gameName: account.gameName, tagLine: account.tagLine, gamesFound };
  } catch (err) {
    if (err instanceof RiotError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: 'Error al conectar la cuenta de Riot' };
  }
}

// ─── disconnectRiot ───────────────────────────────────────────────────────────

export async function disconnectRiot(userId: string): Promise<RiotDisconnectResult> {
  try {
    await Promise.all([
      db.riotChampionMastery.deleteMany({ where: { userId } }),
      db.riotGameStats.deleteMany({ where: { userId } }),
    ]);
    await db.riotAccount.delete({ where: { userId } });
    return { success: true };
  } catch {
    return { success: false, error: 'Error al desconectar la cuenta de Riot' };
  }
}

// ─── getRiotStats ─────────────────────────────────────────────────────────────

export async function getRiotStats(userId: string): Promise<RiotStatsResult> {
  const [account, stats, masteries] = await Promise.all([
    db.riotAccount.findUnique({
      where: { userId },
      select: { gameName: true, tagLine: true, syncedAt: true },
    }),
    db.riotGameStats.findMany({ where: { userId } }),
    db.riotChampionMastery.findMany({ where: { userId }, orderBy: { masteryPoints: 'desc' } }),
  ]);

  if (!account) return { account: null, stats: [] };

  const masteriesByGame = masteries.reduce<Record<string, typeof masteries>>((acc, m) => {
    (acc[m.game] ??= []).push(m);
    return acc;
  }, {});

  return {
    account,
    stats: stats.map((s) => ({
      ...s,
      masteries: (masteriesByGame[s.game] ?? []).slice(0, 5),
      recentMatches: (() => {
        try {
          if (!s.recentMatchesJson) return [];
          const parsed = JSON.parse(s.recentMatchesJson) as unknown;
          return Array.isArray(parsed) ? (parsed as LoLMatchRecord[]) : [];
        } catch {
          return [];
        }
      })(),
    })),
  };
}
