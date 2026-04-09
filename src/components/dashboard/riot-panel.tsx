'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { LoLMatchRecord } from '@/lib/actions/riot';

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
  masteries: Mastery[];
  recentMatches: LoLMatchRecord[];
};

export type RiotPanelData = {
  gameName: string;
  tagLine: string;
  stats: GameStat[];
};

// ─── Tier config ──────────────────────────────────────────────────────────────

const TIER_COLOR: Record<string, string> = {
  IRON: '#6b7280',
  BRONZE: '#b45309',
  SILVER: '#94a3b8',
  GOLD: '#d97706',
  PLATINUM: '#0d9488',
  EMERALD: '#16a34a',
  DIAMOND: '#3b82f6',
  MASTER: '#9333ea',
  GRANDMASTER: '#ef4444',
  CHALLENGER: '#06b6d4',
};

const TIER_EMOJI: Record<string, string> = {
  IRON: '⚫',
  BRONZE: '🟤',
  SILVER: '⚪',
  GOLD: '🟡',
  PLATINUM: '🩵',
  EMERALD: '💚',
  DIAMOND: '💎',
  MASTER: '🟣',
  GRANDMASTER: '🔴',
  CHALLENGER: '🔵',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPts(pts: number): string {
  if (pts >= 1000) return `${Math.floor(pts / 1000)}K pts`;
  return `${pts} pts`;
}

// Static map so Tailwind JIT sees the full class names at build time
const MASTERY_LEVEL_CLASS: Record<number, string> = {
  7: 'text-amber-400',
  6: 'text-purple-400',
  5: 'text-red-400',
};

function masteryLevelClass(level: number): string {
  return MASTERY_LEVEL_CLASS[level] ?? 'text-muted-foreground';
}

function profileIconUrl(iconId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/14.8.1/img/profileicon/${iconId}.png`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const QUEUE_LABEL: Record<number, string> = {
  420: 'Ranked',
  440: 'Flex',
  430: 'Normal',
  400: 'Normal',
  450: 'ARAM',
  1700: 'Arena',
  490: 'Normal',
};

function queueLabel(queueId: number, gameMode: string): string {
  return QUEUE_LABEL[queueId] ?? gameMode;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function SummonerHeader({
  gameName,
  tagLine,
  profileIconId,
  summonerLevel,
  fallbackIcon,
}: {
  gameName: string;
  tagLine: string;
  profileIconId: number | null;
  summonerLevel: number | null;
  fallbackIcon: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-muted">
        {profileIconId != null ? (
          <Image
            src={profileIconUrl(profileIconId)}
            alt="Profile icon"
            fill
            className="object-cover"
            sizes="48px"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-xl">
            {fallbackIcon}
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">
          {gameName}
          <span className="opacity-60">#{tagLine}</span>
        </p>
        {summonerLevel != null && (
          <p className="font-mono text-base font-semibold text-primary">Nivel {summonerLevel}</p>
        )}
      </div>
    </div>
  );
}

function RankedSection({
  tier,
  rank,
  lp,
  wins,
  losses,
}: {
  tier: string | null;
  rank: string | null;
  lp: number | null;
  wins: number | null;
  losses: number | null;
}) {
  const total = (wins ?? 0) + (losses ?? 0);
  const winRate = total > 0 ? Math.round(((wins ?? 0) / total) * 100) : null;
  const color = tier ? (TIER_COLOR[tier] ?? '#6b7280') : null;

  if (!tier) {
    return <p className="mb-4 text-sm text-muted-foreground">Sin partidas clasificatorias</p>;
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span className="text-xl">{TIER_EMOJI[tier] ?? '⚫'}</span>
      <span className="font-display text-lg font-semibold" style={{ color: color ?? undefined }}>
        {tier} {rank ?? ''}
      </span>
      {lp != null && <span className="font-mono text-sm font-medium text-primary">{lp} LP</span>}
      {winRate != null && (
        <span className="font-mono text-sm text-muted-foreground">
          {wins}V / {losses}D · <span className="font-semibold text-foreground">{winRate}%</span>
        </span>
      )}
    </div>
  );
}

function QuickStats({ wins, losses }: { wins: number | null; losses: number | null }) {
  const total = (wins ?? 0) + (losses ?? 0);
  const winRate = total > 0 ? Math.round(((wins ?? 0) / total) * 100) : null;

  if (wins == null && losses == null) return null;

  return (
    <div className="mb-4 flex gap-3">
      <div className="flex flex-1 flex-col items-center rounded-lg border border-border bg-muted/40 py-2">
        <span className="font-mono text-lg font-semibold text-emerald-500">{wins ?? 0}</span>
        <span className="text-[10px] text-muted-foreground">Victorias</span>
      </div>
      <div className="flex flex-1 flex-col items-center rounded-lg border border-border bg-muted/40 py-2">
        <span className="font-mono text-lg font-semibold text-red-400">{losses ?? 0}</span>
        <span className="text-[10px] text-muted-foreground">Derrotas</span>
      </div>
      <div className="flex flex-1 flex-col items-center rounded-lg border border-border bg-muted/40 py-2">
        <span className="font-mono text-lg font-semibold text-primary">
          {winRate != null ? `${winRate}%` : '—'}
        </span>
        <span className="text-[10px] text-muted-foreground">Win Rate</span>
      </div>
    </div>
  );
}

function MasteryList({
  masteries,
  label,
  emptyIcon,
}: {
  masteries: Mastery[];
  label: string;
  emptyIcon: string;
}) {
  if (masteries.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="space-y-2">
        {masteries.slice(0, 5).map((m) => (
          <div key={m.championId} className="flex items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
              {m.championImg ? (
                <Image
                  src={m.championImg}
                  alt={m.championName}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-lg">
                  {emptyIcon}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{m.championName}</p>
              <p className="font-mono text-[10px]">
                <span className={masteryLevelClass(m.masteryLevel)}>Nv.{m.masteryLevel}</span>
                <span className="text-muted-foreground"> · {formatPts(m.masteryPoints)}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchHistory({ matches }: { matches: LoLMatchRecord[] }) {
  if (matches.length === 0) {
    return (
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Últimas partidas</p>
        <p className="text-xs text-muted-foreground">
          Sin partidas recientes. Sincronizá tu cuenta.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">Últimas partidas</p>
      <div className="space-y-1">
        {matches.map((m) => (
          <div
            key={m.matchId}
            className={[
              'flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60',
              m.win ? 'bg-emerald-500/5' : 'bg-red-500/5',
            ].join(' ')}
          >
            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted">
              {m.championImg ? (
                <Image
                  src={m.championImg}
                  alt={m.championName}
                  fill
                  className="object-cover"
                  sizes="32px"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-sm">⚔️</span>
              )}
            </div>
            <span className="w-16 shrink-0 truncate text-sm font-medium leading-none">
              {m.championName}
            </span>
            <span
              className="w-14 shrink-0 text-xs font-medium"
              style={{ color: m.win ? '#4ADE80' : '#F87171' }}
            >
              {m.win ? 'Victoria' : 'Derrota'}
            </span>
            <span className="font-mono text-xs text-foreground">
              {m.kills}/{m.deaths}/{m.assists}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {formatDuration(m.duration)}
            </span>
            <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {queueLabel(m.queueId, m.gameMode)}
            </span>
          </div>
        ))}
      </div>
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
  return (
    <div>
      <SummonerHeader
        gameName={gameName}
        tagLine={tagLine}
        profileIconId={stat.profileIconId}
        summonerLevel={stat.summonerLevel}
        fallbackIcon="⚔️"
      />
      <RankedSection
        tier={stat.rankedTier}
        rank={stat.rankedRank}
        lp={stat.rankedLP}
        wins={stat.wins}
        losses={stat.losses}
      />
      <QuickStats wins={stat.wins} losses={stat.losses} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MasteryList masteries={stat.masteries} label="Maestría de campeones" emptyIcon="⚔️" />
        <MatchHistory matches={stat.recentMatches} />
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
  return (
    <div>
      <SummonerHeader
        gameName={gameName}
        tagLine={tagLine}
        profileIconId={stat.profileIconId}
        summonerLevel={stat.summonerLevel}
        fallbackIcon="🃏"
      />
      <RankedSection
        tier={stat.rankedTier}
        rank={stat.rankedRank}
        lp={stat.rankedLP}
        wins={stat.wins}
        losses={stat.losses}
      />
      <QuickStats wins={stat.wins} losses={stat.losses} />
      <MasteryList masteries={stat.masteries} label="Unidades más usadas" emptyIcon="🃏" />
    </div>
  );
}

function ValTab({ gameName, tagLine }: { gameName: string; tagLine: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎯</span>
        <p className="font-mono text-sm text-muted-foreground">
          {gameName}
          <span className="opacity-60">#{tagLine}</span>
        </p>
      </div>
      <p className="text-sm font-medium text-foreground">Estadísticas de Valorant próximamente</p>
      <p className="text-xs text-muted-foreground">
        La API de Valorant requiere permisos adicionales actualmente en revisión
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const GAME_CONFIG: Record<string, { label: string; emoji: string }> = {
  lol: { label: 'LoL', emoji: '⚔️' },
  tft: { label: 'TFT', emoji: '🃏' },
  valorant: { label: 'Valorant', emoji: '🎯' },
};

const GAME_ORDER = ['lol', 'valorant', 'tft'];

export function RiotDashboardPanel({ data }: { data: RiotPanelData }) {
  const statByGame = Object.fromEntries(data.stats.map((s) => [s.game, s]));

  // LoL/TFT only shown when data exists; Valorant always shown
  const tabs = GAME_ORDER.filter((g) => g === 'valorant' || statByGame[g] != null);

  const [activeTab, setActiveTab] = useState(tabs[0] ?? 'valorant');

  if (tabs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Ningún juego de Riot detectado. Intentá sincronizar de nuevo.
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-[600]">Riot Games</h3>
          <p className="font-mono text-xs text-muted-foreground">
            {data.gameName}
            <span className="opacity-60">#{data.tagLine}</span>
          </p>
        </div>
        {/* Game tabs */}
        <div className="flex gap-1">
          {tabs.map((game) => {
            const cfg = GAME_CONFIG[game];
            const isActive = game === activeTab;
            return (
              <button
                key={game}
                onClick={() => setActiveTab(game)}
                className={[
                  'rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                ].join(' ')}
              >
                {cfg?.emoji} {cfg?.label ?? game}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'lol' && statByGame['lol'] && (
        <LolTab stat={statByGame['lol']} gameName={data.gameName} tagLine={data.tagLine} />
      )}
      {activeTab === 'tft' && statByGame['tft'] && (
        <TftTab stat={statByGame['tft']} gameName={data.gameName} tagLine={data.tagLine} />
      )}
      {activeTab === 'valorant' && <ValTab gameName={data.gameName} tagLine={data.tagLine} />}
    </div>
  );
}
