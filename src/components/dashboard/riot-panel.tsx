'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { LoLMatchRecord } from '@/lib/actions/riot';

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

// ─── Rank badge ───────────────────────────────────────────────────────────────

function RankBadge({ tier, rank, lp }: { tier: string; rank: string | null; lp: number | null }) {
  const bg = TIER_BG[tier] ?? '#4A4A4A';
  const emoji = TIER_EMOJI[tier] ?? '⚫';
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded px-2.5 py-1"
      style={{
        background: `linear-gradient(135deg, ${bg}60, ${bg}20)`,
        border: `1px solid ${bg}80`,
      }}
    >
      <span className="text-sm">{emoji}</span>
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

// ─── Summoner profile (left column top) ──────────────────────────────────────

function SummonerProfile({
  gameName,
  tagLine,
  profileIconId,
  summonerLevel,
  rankedTier,
  rankedRank,
  rankedLP,
  wins,
  losses,
}: {
  gameName: string;
  tagLine: string;
  profileIconId: number | null;
  summonerLevel: number | null;
  rankedTier: string | null;
  rankedRank: string | null;
  rankedLP: number | null;
  wins: number | null;
  losses: number | null;
}) {
  const total = (wins ?? 0) + (losses ?? 0);
  const winRate = total > 0 ? Math.round(((wins ?? 0) / total) * 100) : null;

  return (
    <div className="space-y-2.5">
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

      {rankedTier ? (
        <RankBadge tier={rankedTier} rank={rankedRank} lp={rankedLP} />
      ) : (
        <p className="text-xs" style={{ color: C.textMuted }}>
          Sin partidas clasificatorias
        </p>
      )}

      {winRate != null && (
        <p className="font-mono text-xs" style={{ color: C.textMuted }}>
          {wins}V · {losses}D · <span style={{ color: C.text }}>{winRate}%</span> WR
        </p>
      )}
    </div>
  );
}

// ─── Champion mastery list ────────────────────────────────────────────────────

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

// ─── Match card (expandable) ──────────────────────────────────────────────────

function MatchCard({
  match,
  isExpanded,
  onToggle,
}: {
  match: LoLMatchRecord;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const kda = kdaRatio(match.kills, match.deaths, match.assists);
  const items = match.items ?? [];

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

        {/* Duration + toggle */}
        <div className="shrink-0 text-right">
          <p className="font-mono text-xs" style={{ color: C.textMuted }}>
            {formatDuration(match.duration)}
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
          {/* Items */}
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

          {/* CS + Damage */}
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
        </div>
      )}
    </div>
  );
}

// ─── Match history section ────────────────────────────────────────────────────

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
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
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
  return (
    <div className="flex min-h-0 gap-0">
      {/* Left column — profile + masteries */}
      <div className="w-[38%] shrink-0 pr-4">
        <SummonerProfile
          gameName={gameName}
          tagLine={tagLine}
          profileIconId={stat.profileIconId}
          summonerLevel={stat.summonerLevel}
          rankedTier={stat.rankedTier}
          rankedRank={stat.rankedRank}
          rankedLP={stat.rankedLP}
          wins={stat.wins}
          losses={stat.losses}
        />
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

        {/* Tabs */}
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
