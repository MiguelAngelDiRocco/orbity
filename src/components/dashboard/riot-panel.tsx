'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { LoLMatchRecord, MatchParticipant, MatchObjectives } from '@/lib/actions/riot';

// ─── LoL palette ─────────────────────────────────────────────────────────────

const C = {
  bgPanel: '#010A13',
  bgSurface: '#0A1628',
  borderGold: 'rgba(200, 170, 110, 0.3)',
  gold: '#C8AA6E',
  teal: '#0BC4B8',
  win: '#0BC4B8',
  loss: '#C84B4B',
  text: '#F0E6D2',
  textMuted: '#A0916D',
  blue: '#4A9EE0',
  red: '#C84B4B',
} as const;

const TIER_BG: Record<string, string> = {
  IRON: '#4A3728',
  BRONZE: '#8C5E3C',
  SILVER: '#8B9BB4',
  GOLD: '#C8AA6E',
  PLATINUM: '#4FC4CF',
  EMERALD: '#52BF72',
  DIAMOND: '#9B9BDF',
  MASTER: '#C44FBF',
  GRANDMASTER: '#C44FBF',
  CHALLENGER: '#C44FBF',
};

// ─── Types ────────────────────────────────────────────────────────────────────

type Mastery = {
  championId: number;
  championName: string;
  championImg: string | null;
  masteryLevel: number;
  masteryPoints: number;
};

type GameStat = {
  game: string;
  profileIconId: number | null;
  summonerLevel: number | null;
  rankedTier: string | null;
  rankedRank: string | null;
  rankedLP: number | null;
  wins: number | null;
  losses: number | null;
  rankedFlexTier: string | null;
  rankedFlexRank: string | null;
  rankedFlexLP: number | null;
  rankedFlexWins: number | null;
  rankedFlexLosses: number | null;
  masteries: Mastery[];
  recentMatches: LoLMatchRecord[];
};

export type RiotPanelData = {
  gameName: string;
  tagLine: string;
  stats: GameStat[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatPts(pts: number): string {
  if (pts >= 1000) return `${Math.floor(pts / 1000)}K`;
  return String(pts);
}

function formatDmg(dmg: number): string {
  if (dmg >= 1000) return `${(dmg / 1000).toFixed(1)}K`;
  return String(dmg);
}

function kdaRatio(k: number, d: number, a: number): string {
  if (d === 0) return 'Perfect';
  return ((k + a) / d).toFixed(1);
}

function relativeDate(ms: number): string {
  const diff = Date.now() - ms;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `hace ${d}d`;
  const w = Math.floor(d / 7);
  if (w < 5) return `hace ${w}sem`;
  return new Date(ms).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

const QUEUE_LABEL: Record<number, string> = {
  420: 'RANKED',
  440: 'FLEX',
  430: 'NORMAL',
  400: 'NORMAL',
  450: 'ARAM',
  1700: 'ARENA',
  490: 'NORMAL',
};

function queueLabel(queueId: number, gameMode: string): string {
  return QUEUE_LABEL[queueId] ?? gameMode;
}

function profileIconUrl(iconId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/14.8.1/img/profileicon/${iconId}.png`;
}

function rankEmblemUrl(tier: string): string {
  return `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/assets/ranked/emblems/emblem-${tier.toLowerCase()}.png`;
}

// ─── ObjectivesTab data ───────────────────────────────────────────────────────

const OBJECTIVE_ROWS: { label: string; getVal: (o: MatchObjectives) => number }[] = [
  { label: 'Dragón', getVal: (o) => o.dragonKills },
  { label: 'Barón', getVal: (o) => o.baronKills },
  { label: 'Torres', getVal: (o) => o.towerKills },
  { label: 'Herald', getVal: (o) => o.riftHeraldKills },
];

// ─── RankBadge ────────────────────────────────────────────────────────────────

function RankBadge({ tier, rank, lp }: { tier: string; rank: string | null; lp: number | null }) {
  const bg = TIER_BG[tier] ?? '#4A4A4A';
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded px-2.5 py-1"
      style={{
        background: `linear-gradient(135deg, ${bg}60, ${bg}20)`,
        border: `1px solid ${bg}80`,
      }}
    >
      <span
        className="font-display text-xs font-bold uppercase"
        style={{ color: C.text, letterSpacing: '0.05em' }}
      >
        {tier} {rank ?? ''}
      </span>
      {lp != null && (
        <span className="font-mono text-xs" style={{ color: C.gold }}>
          · {lp} LP
        </span>
      )}
    </div>
  );
}

// ─── RankSection ─────────────────────────────────────────────────────────────

type RankEntry = {
  tier: string;
  rank: string | null;
  lp: number | null;
  wins: number | null;
  losses: number | null;
};

function RankSection({ solo, flex }: { solo: RankEntry | null; flex: RankEntry | null }) {
  const hasBoth = solo != null && flex != null;
  const [tab, setTab] = useState<'solo' | 'flex'>(solo != null ? 'solo' : 'flex');
  const display = hasBoth ? (tab === 'solo' ? solo : flex) : (solo ?? flex);

  if (!display) {
    return (
      <p className="mt-2 text-xs" style={{ color: C.textMuted }}>
        Sin partidas clasificatorias
      </p>
    );
  }

  const total = (display.wins ?? 0) + (display.losses ?? 0);
  const wr = total > 0 ? Math.round(((display.wins ?? 0) / total) * 100) : null;
  const tierColor = TIER_BG[display.tier] ?? C.textMuted;

  return (
    <div className="mt-3">
      {hasBoth && (
        <div className="mb-2 flex">
          {(['solo', 'flex'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-2.5 py-1 font-mono text-[10px] transition-colors"
              style={{
                color: tab === t ? C.gold : C.textMuted,
                borderBottom: tab === t ? `1px solid ${C.gold}` : '1px solid transparent',
                background: 'transparent',
              }}
            >
              {t === 'solo' ? 'Solo/Dúo' : 'Flex'}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="relative shrink-0" style={{ width: 56, height: 56 }}>
          <Image
            src={rankEmblemUrl(display.tier)}
            alt={display.tier}
            fill
            className="object-contain"
            sizes="56px"
          />
        </div>
        <div>
          <p
            className="font-display text-sm font-bold uppercase"
            style={{ color: tierColor, letterSpacing: '0.06em' }}
          >
            {display.tier} {display.rank ?? ''}
          </p>
          <p className="font-mono text-xs" style={{ color: C.gold }}>
            {display.lp ?? 0} LP
          </p>
          {wr != null && (
            <p className="font-mono text-[10px]" style={{ color: C.textMuted }}>
              {display.wins}V · {display.losses}D · <span style={{ color: C.text }}>{wr}%</span> WR
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── HonorSection ────────────────────────────────────────────────────────────

function HonorSection() {
  return (
    <div
      className="mt-3 flex items-center gap-2.5 rounded px-3 py-2"
      style={{
        background: 'rgba(200,170,110,0.04)',
        border: `1px solid ${C.borderGold}`,
      }}
    >
      <span className="text-base">🛡️</span>
      <div>
        <p
          className="font-mono text-[9px] uppercase tracking-widest"
          style={{ color: C.textMuted }}
        >
          Honor
        </p>
        <p className="font-mono text-xs font-semibold" style={{ color: C.text }}>
          Nivel —
        </p>
      </div>
    </div>
  );
}

// ─── SummonerProfile ─────────────────────────────────────────────────────────

function SummonerProfile({
  gameName,
  tagLine,
  profileIconId,
  summonerLevel,
}: {
  gameName: string;
  tagLine: string;
  profileIconId: number | null;
  summonerLevel: number | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative shrink-0 overflow-hidden rounded-full"
        style={{ width: 52, height: 52, border: `2px solid ${C.gold}` }}
      >
        {profileIconId != null ? (
          <Image
            src={profileIconUrl(profileIconId)}
            alt="Profile icon"
            fill
            className="object-cover"
            sizes="52px"
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center text-xl"
            style={{ background: C.bgSurface }}
          >
            ⚔️
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-semibold" style={{ color: C.text }}>
          {gameName}
          <span style={{ color: C.textMuted }}>#{tagLine}</span>
        </p>
        {summonerLevel != null && (
          <p className="font-mono text-sm font-semibold" style={{ color: C.gold }}>
            Nivel {summonerLevel}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── MasterySection ──────────────────────────────────────────────────────────

function MasterySection({ masteries, label }: { masteries: Mastery[]; label: string }) {
  if (masteries.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="mb-2 text-[10px] uppercase tracking-widest" style={{ color: C.textMuted }}>
        {label}
      </p>
      <div className="space-y-1.5">
        {masteries.slice(0, 5).map((m) => {
          const levelEmoji =
            m.masteryLevel >= 7
              ? '🟡'
              : m.masteryLevel === 6
                ? '🟣'
                : m.masteryLevel === 5
                  ? '🔴'
                  : '⚪';
          const hasBorder = m.masteryLevel >= 7;
          return (
            <div key={m.championId} className="flex items-center gap-2">
              <div
                className="relative shrink-0 overflow-hidden rounded"
                style={{
                  width: 40,
                  height: 40,
                  border: hasBorder ? `1px solid ${C.gold}` : `1px solid ${C.borderGold}`,
                }}
              >
                {m.championImg ? (
                  <Image
                    src={m.championImg}
                    alt={m.championName}
                    fill
                    className="object-cover"
                    sizes="40px"
                  />
                ) : (
                  <span
                    className="flex h-full w-full items-center justify-center text-sm"
                    style={{ background: C.bgSurface }}
                  >
                    ⚔️
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium" style={{ color: C.text }}>
                  {m.championName}
                </p>
                <p className="font-mono text-[10px]" style={{ color: C.textMuted }}>
                  {levelEmoji} {formatPts(m.masteryPoints)} pts
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ScoreboardTab ───────────────────────────────────────────────────────────

function ScoreboardTab({
  participants,
  playerPuuid,
}: {
  participants: MatchParticipant[];
  playerPuuid: string;
}) {
  const blueTeam = participants.filter((p) => p.teamId === 100);
  const redTeam = participants.filter((p) => p.teamId === 200);
  const maxDmg = Math.max(...participants.map((p) => p.damageDealt), 1);

  const renderTeam = (team: MatchParticipant[], color: string, teamLabel: string) => (
    <div>
      <p className="mb-1 font-mono text-[9px] uppercase tracking-widest" style={{ color }}>
        {teamLabel}
      </p>
      <div className="space-y-0.5">
        {team.map((p) => {
          const isMe = p.puuid === playerPuuid;
          const dmgPct = Math.round((p.damageDealt / maxDmg) * 100);
          return (
            <div
              key={p.puuid}
              className="flex items-center gap-1 rounded px-1 py-0.5"
              style={{
                background: isMe ? 'rgba(200,170,110,0.08)' : 'transparent',
                borderLeft: `2px solid ${isMe ? C.gold : 'transparent'}`,
              }}
            >
              {/* Champion */}
              <div
                className="relative shrink-0 overflow-hidden rounded-sm"
                style={{ width: 26, height: 26 }}
              >
                {p.championImg ? (
                  <Image
                    src={p.championImg}
                    alt={p.championName}
                    fill
                    className="object-cover"
                    sizes="26px"
                  />
                ) : (
                  <span
                    className="flex h-full w-full items-center justify-center text-[9px]"
                    style={{ background: C.bgPanel }}
                  >
                    ⚔
                  </span>
                )}
              </div>
              {/* Name */}
              <p
                className="w-[76px] shrink-0 truncate text-[10px] font-medium"
                style={{ color: isMe ? C.gold : C.text }}
              >
                {p.summonerName}
              </p>
              {/* KDA */}
              <span
                className="w-[52px] shrink-0 text-center font-mono text-[10px]"
                style={{ color: C.textMuted }}
              >
                {p.kills}/{p.deaths}/{p.assists}
              </span>
              {/* CS */}
              <span
                className="w-[22px] shrink-0 text-right font-mono text-[10px]"
                style={{ color: C.textMuted }}
              >
                {p.cs}
              </span>
              {/* Dmg bar */}
              <div
                className="shrink-0"
                style={{
                  width: 36,
                  height: 4,
                  background: 'rgba(200,170,110,0.12)',
                  borderRadius: 2,
                }}
              >
                <div
                  style={{
                    width: `${dmgPct}%`,
                    height: '100%',
                    background: p.win ? C.teal : C.loss,
                    borderRadius: 2,
                  }}
                />
              </div>
              {/* Items */}
              <div className="flex shrink-0 gap-px">
                {p.items.slice(0, 6).map((itemId, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-sm"
                    style={{
                      width: 18,
                      height: 18,
                      background: C.bgPanel,
                      border: `1px solid ${C.borderGold}`,
                    }}
                  >
                    {itemId > 0 && (
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/14.8.1/img/item/${itemId}.png`}
                        alt=""
                        width={18}
                        height={18}
                        className="object-cover"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {renderTeam(blueTeam, C.blue, 'Equipo Azul')}
      {renderTeam(redTeam, C.red, 'Equipo Rojo')}
    </div>
  );
}

// ─── ObjectivesTab ───────────────────────────────────────────────────────────

function ObjectivesTab({ objectives }: { objectives: MatchObjectives[] }) {
  const blue = objectives.find((o) => o.teamId === 100);
  const red = objectives.find((o) => o.teamId === 200);

  return (
    <div className="space-y-1.5">
      <div className="mb-1 grid grid-cols-[1fr_5rem_1fr] items-center gap-2">
        <p
          className="font-mono text-[9px] uppercase tracking-widest text-center"
          style={{ color: C.blue }}
        >
          Azul
        </p>
        <span />
        <p
          className="font-mono text-[9px] uppercase tracking-widest text-center"
          style={{ color: C.red }}
        >
          Rojo
        </p>
      </div>
      {OBJECTIVE_ROWS.map(({ label, getVal }) => {
        const bVal = blue ? getVal(blue) : 0;
        const rVal = red ? getVal(red) : 0;
        return (
          <div key={label} className="grid grid-cols-[1fr_5rem_1fr] items-center gap-2">
            <p
              className="font-mono text-sm font-bold text-center"
              style={{ color: bVal > rVal ? C.win : bVal < rVal ? C.loss : C.text }}
            >
              {bVal}
            </p>
            <p className="text-center text-[10px]" style={{ color: C.textMuted }}>
              {label}
            </p>
            <p
              className="font-mono text-sm font-bold text-center"
              style={{ color: rVal > bVal ? C.win : rVal < bVal ? C.loss : C.text }}
            >
              {rVal}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// ─── MatchCard ────────────────────────────────────────────────────────────────

function MatchCard({
  match,
  isExpanded,
  onToggle,
}: {
  match: LoLMatchRecord;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const [expandTab, setExpandTab] = useState<'scoreboard' | 'objectives'>('scoreboard');
  const kda = kdaRatio(match.kills, match.deaths, match.assists);
  const items = match.items ?? [];
  const hasScoreboard = (match.participants?.length ?? 0) > 0;
  const ts = match.gameCreation ?? match.timestamp;

  return (
    <div className="overflow-hidden rounded" style={{ border: `1px solid ${C.borderGold}` }}>
      {/* Main row */}
      <div
        className="flex cursor-pointer items-center gap-2 px-3 py-2 transition-colors hover:brightness-110"
        style={{
          background: match.win ? 'rgba(11,196,184,0.05)' : 'rgba(200,75,75,0.05)',
          borderLeft: `3px solid ${match.win ? C.win : C.loss}`,
        }}
        onClick={onToggle}
      >
        {/* Champion image */}
        <div
          className="relative shrink-0 overflow-hidden rounded"
          style={{ width: 44, height: 44, border: `1px solid ${C.borderGold}` }}
        >
          {match.championImg ? (
            <Image
              src={match.championImg}
              alt={match.championName}
              fill
              className="object-cover"
              sizes="44px"
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center text-sm"
              style={{ background: C.bgSurface }}
            >
              ⚔️
            </span>
          )}
        </div>

        {/* Result + KDA */}
        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-center gap-2">
            <span
              className="font-display text-[11px] font-bold uppercase"
              style={{ color: match.win ? C.win : C.loss, letterSpacing: '0.05em' }}
            >
              {match.win ? 'Victoria' : 'Derrota'}
            </span>
            <span
              className="rounded-full px-1.5 py-0.5 font-mono text-[9px]"
              style={{
                background: C.bgSurface,
                color: C.textMuted,
                border: `1px solid ${C.borderGold}`,
              }}
            >
              {queueLabel(match.queueId, match.gameMode)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs">
              <span style={{ color: C.text }}>{match.kills}</span>
              <span style={{ color: C.textMuted }}> / </span>
              <span style={{ color: C.loss }}>{match.deaths}</span>
              <span style={{ color: C.textMuted }}> / </span>
              <span style={{ color: C.text }}>{match.assists}</span>
            </span>
            <span className="font-mono text-[10px]" style={{ color: C.gold }}>
              {kda === 'Perfect' ? '∞' : kda} KDA
            </span>
          </div>
        </div>

        {/* Duration + timestamp + toggle */}
        <div className="shrink-0 text-right">
          <p className="font-mono text-xs" style={{ color: C.textMuted }}>
            {formatDuration(match.duration)}
          </p>
          <p className="font-mono text-[10px]" style={{ color: C.textMuted }}>
            {relativeDate(ts)}
          </p>
          <p className="text-[10px]" style={{ color: isExpanded ? C.gold : C.textMuted }}>
            {isExpanded ? '▲' : '▼'}
          </p>
        </div>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div
          className="px-3 py-2"
          style={{
            background: C.bgSurface,
            borderLeft: `3px solid ${match.win ? C.win : C.loss}`,
            borderTop: `1px solid ${C.borderGold}`,
          }}
        >
          {hasScoreboard ? (
            <>
              {/* Expand tab switcher */}
              <div className="mb-2 flex" style={{ borderBottom: `1px solid ${C.borderGold}` }}>
                {(['scoreboard', 'objectives'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandTab(t);
                    }}
                    className="px-3 py-1 font-mono text-[10px] transition-colors"
                    style={{
                      color: expandTab === t ? C.gold : C.textMuted,
                      borderBottom:
                        expandTab === t ? `2px solid ${C.gold}` : '2px solid transparent',
                      background: 'transparent',
                    }}
                  >
                    {t === 'scoreboard' ? 'Marcador' : 'Objetivos'}
                  </button>
                ))}
              </div>

              {expandTab === 'scoreboard' && match.participants && match.playerPuuid && (
                <ScoreboardTab participants={match.participants} playerPuuid={match.playerPuuid} />
              )}
              {expandTab === 'objectives' && match.objectives && (
                <ObjectivesTab objectives={match.objectives} />
              )}
            </>
          ) : (
            /* Legacy fallback for old records without participants */
            <>
              <div className="mb-2 flex gap-1">
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const itemId = items[i] ?? 0;
                  return (
                    <div
                      key={i}
                      className="overflow-hidden rounded"
                      style={{
                        width: 28,
                        height: 28,
                        background: C.bgPanel,
                        border: `1px solid ${C.borderGold}`,
                      }}
                    >
                      {itemId > 0 && (
                        <Image
                          src={`https://ddragon.leagueoflegends.com/cdn/14.8.1/img/item/${itemId}.png`}
                          alt={`Item ${itemId}`}
                          width={28}
                          height={28}
                          className="object-cover"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4">
                {match.cs != null && (
                  <span className="font-mono text-[10px]" style={{ color: C.textMuted }}>
                    CS: <span style={{ color: C.text }}>{match.cs}</span>
                  </span>
                )}
                {match.damageDealt != null && (
                  <span className="font-mono text-[10px]" style={{ color: C.textMuted }}>
                    Daño: <span style={{ color: C.text }}>{formatDmg(match.damageDealt)}</span>
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── MatchHistorySection ─────────────────────────────────────────────────────

function MatchHistorySection({ matches }: { matches: LoLMatchRecord[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div>
      <p className="mb-3 text-[10px] uppercase tracking-widest" style={{ color: C.textMuted }}>
        Últimas Partidas
      </p>
      {matches.length === 0 ? (
        <p className="text-xs" style={{ color: C.textMuted }}>
          Sin partidas recientes. Sincronizá tu cuenta.
        </p>
      ) : (
        <div className="max-h-[520px] space-y-1.5 overflow-y-auto pr-1">
          {matches.map((m) => (
            <MatchCard
              key={m.matchId}
              match={m}
              isExpanded={expandedId === m.matchId}
              onToggle={() => setExpandedId((prev) => (prev === m.matchId ? null : m.matchId))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab contents ─────────────────────────────────────────────────────────────

function LolTab({
  stat,
  gameName,
  tagLine,
}: {
  stat: GameStat;
  gameName: string;
  tagLine: string;
}) {
  const soloRank = stat.rankedTier
    ? {
        tier: stat.rankedTier,
        rank: stat.rankedRank,
        lp: stat.rankedLP,
        wins: stat.wins,
        losses: stat.losses,
      }
    : null;

  const flexRank = stat.rankedFlexTier
    ? {
        tier: stat.rankedFlexTier,
        rank: stat.rankedFlexRank,
        lp: stat.rankedFlexLP,
        wins: stat.rankedFlexWins,
        losses: stat.rankedFlexLosses,
      }
    : null;

  return (
    <div className="flex min-h-0 gap-0">
      {/* Left column */}
      <div className="w-[38%] shrink-0 pr-4">
        <SummonerProfile
          gameName={gameName}
          tagLine={tagLine}
          profileIconId={stat.profileIconId}
          summonerLevel={stat.summonerLevel}
        />
        <RankSection solo={soloRank} flex={flexRank} />
        <HonorSection />
        <MasterySection masteries={stat.masteries} label="Maestría" />
      </div>

      {/* Divider */}
      <div
        className="mx-1 shrink-0 self-stretch"
        style={{ width: 1, background: 'rgba(200,170,110,0.2)' }}
      />

      {/* Right column — match history */}
      <div className="min-w-0 flex-1 pl-4">
        <MatchHistorySection matches={stat.recentMatches} />
      </div>
    </div>
  );
}

function TftTab({
  stat,
  gameName,
  tagLine,
}: {
  stat: GameStat;
  gameName: string;
  tagLine: string;
}) {
  const total = (stat.wins ?? 0) + (stat.losses ?? 0);
  const winRate = total > 0 ? Math.round(((stat.wins ?? 0) / total) * 100) : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div
          className="relative shrink-0 overflow-hidden rounded-full"
          style={{ width: 52, height: 52, border: `2px solid ${C.gold}` }}
        >
          {stat.profileIconId != null ? (
            <Image
              src={profileIconUrl(stat.profileIconId)}
              alt="Profile icon"
              fill
              className="object-cover"
              sizes="52px"
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center text-xl"
              style={{ background: C.bgSurface }}
            >
              🃏
            </span>
          )}
        </div>
        <div>
          <p className="font-display text-sm font-semibold" style={{ color: C.text }}>
            {gameName}
            <span style={{ color: C.textMuted }}>#{tagLine}</span>
          </p>
          {stat.summonerLevel != null && (
            <p className="font-mono text-sm font-semibold" style={{ color: C.gold }}>
              Nivel {stat.summonerLevel}
            </p>
          )}
        </div>
      </div>

      {stat.rankedTier ? (
        <RankBadge tier={stat.rankedTier} rank={stat.rankedRank} lp={stat.rankedLP} />
      ) : (
        <p className="text-xs" style={{ color: C.textMuted }}>
          Sin partidas clasificatorias
        </p>
      )}

      {winRate != null && (
        <p className="font-mono text-xs" style={{ color: C.textMuted }}>
          {stat.wins}V · {stat.losses}D · <span style={{ color: C.text }}>{winRate}%</span> WR
        </p>
      )}

      <MasterySection masteries={stat.masteries} label="Unidades" />
    </div>
  );
}

function ValTab({ gameName, tagLine }: { gameName: string; tagLine: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎯</span>
        <p className="font-mono text-sm" style={{ color: C.textMuted }}>
          {gameName}
          <span className="opacity-60">#{tagLine}</span>
        </p>
      </div>
      <p className="text-sm font-medium" style={{ color: C.text }}>
        Estadísticas de Valorant próximamente
      </p>
      <p className="text-xs" style={{ color: C.textMuted }}>
        La API de Valorant requiere permisos adicionales actualmente en revisión
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const GAME_CONFIG: Record<string, { label: string; fullName: string; emoji: string }> = {
  lol: { label: 'LoL', fullName: 'League of Legends', emoji: '⚔️' },
  tft: { label: 'TFT', fullName: 'Teamfight Tactics', emoji: '🃏' },
  valorant: { label: 'Valorant', fullName: 'Valorant', emoji: '🎯' },
};

const GAME_ORDER = ['lol', 'valorant', 'tft'];

export function RiotDashboardPanel({ data }: { data: RiotPanelData }) {
  const statByGame = Object.fromEntries(data.stats.map((s) => [s.game, s]));
  const tabs = GAME_ORDER.filter((g) => g === 'valorant' || statByGame[g] != null);

  const [activeTab, setActiveTab] = useState(tabs[0] ?? 'valorant');
  const activeCfg = GAME_CONFIG[activeTab];

  if (tabs.length === 0) {
    return (
      <p className="text-sm" style={{ color: C.textMuted }}>
        Ningún juego de Riot detectado. Intentá sincronizar de nuevo.
      </p>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-xl"
      style={{
        background: C.bgPanel,
        border: `1px solid ${C.borderGold}`,
        boxShadow: 'inset 0 0 60px rgba(200,170,110,0.03)',
      }}
    >
      {/* Panel header */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{ borderBottom: `1px solid ${C.borderGold}` }}
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">{activeCfg?.emoji}</span>
          <h3
            className="font-display font-bold uppercase"
            style={{ color: C.gold, letterSpacing: '0.15em', fontSize: 13 }}
          >
            {activeCfg?.fullName ?? activeTab}
          </h3>
        </div>

        {/* Game tabs */}
        <div className="flex">
          {tabs.map((game) => {
            const cfg = GAME_CONFIG[game];
            const isActive = game === activeTab;
            return (
              <button
                key={game}
                onClick={() => setActiveTab(game)}
                className="px-3 py-2 font-mono text-xs font-medium transition-colors"
                style={{
                  color: isActive ? C.gold : C.textMuted,
                  borderBottom: isActive ? `2px solid ${C.gold}` : '2px solid transparent',
                  background: 'transparent',
                }}
              >
                {cfg?.emoji} {cfg?.label ?? game}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="p-5">
        {activeTab === 'lol' && statByGame['lol'] && (
          <LolTab stat={statByGame['lol']} gameName={data.gameName} tagLine={data.tagLine} />
        )}
        {activeTab === 'tft' && statByGame['tft'] && (
          <TftTab stat={statByGame['tft']} gameName={data.gameName} tagLine={data.tagLine} />
        )}
        {activeTab === 'valorant' && <ValTab gameName={data.gameName} tagLine={data.tagLine} />}
      </div>
    </div>
  );
}
