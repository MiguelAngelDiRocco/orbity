'use client';

import { useState } from 'react';
import Image from 'next/image';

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
  summonerLevel: number | null;
  rankedTier: string | null;
  rankedRank: string | null;
  rankedLP: number | null;
  wins: number | null;
  losses: number | null;
  masteries: Mastery[];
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

function TierBadge({ tier, rank, lp }: { tier: string; rank?: string | null; lp?: number | null }) {
  const color = TIER_COLOR[tier] ?? '#6b7280';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-xs font-medium"
      style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}40` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {tier} {rank ?? ''}
      {lp != null ? ` · ${lp} LP` : ''}
    </span>
  );
}

// ─── Tab contents ─────────────────────────────────────────────────────────────

function LolTab({ stat }: { stat: GameStat }) {
  const total = (stat.wins ?? 0) + (stat.losses ?? 0);
  const winRate = total > 0 ? Math.round(((stat.wins ?? 0) / total) * 100) : null;

  return (
    <div className="space-y-4">
      {/* Summoner level + rank */}
      <div className="flex flex-wrap items-center gap-3">
        {stat.summonerLevel != null && (
          <span className="font-mono text-sm text-muted-foreground">
            Nv. <span className="font-semibold text-foreground">{stat.summonerLevel}</span>
          </span>
        )}
        {stat.rankedTier && (
          <TierBadge tier={stat.rankedTier} rank={stat.rankedRank} lp={stat.rankedLP} />
        )}
        {winRate != null && (
          <span className="font-mono text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{winRate}%</span> WR
            <span className="ml-1 text-xs">
              ({stat.wins}V / {stat.losses}D)
            </span>
          </span>
        )}
      </div>

      {/* Champion masteries */}
      {stat.masteries.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Maestría de campeones</p>
          <div className="flex flex-wrap gap-3">
            {stat.masteries.slice(0, 3).map((m) => (
              <div key={m.championId} className="flex items-center gap-2">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {m.championImg ? (
                    <Image
                      src={m.championImg}
                      alt={m.championName}
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-lg">
                      ⚔️
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.championName}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Nv.{m.masteryLevel} · {m.masteryPoints.toLocaleString('es-AR')} pts
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TftTab({ stat }: { stat: GameStat }) {
  const total = (stat.wins ?? 0) + (stat.losses ?? 0);
  const winRate = total > 0 ? Math.round(((stat.wins ?? 0) / total) * 100) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {stat.rankedTier ? (
          <TierBadge tier={stat.rankedTier} rank={stat.rankedRank} lp={stat.rankedLP} />
        ) : (
          <span className="font-mono text-sm text-muted-foreground">Sin rango registrado</span>
        )}
        {winRate != null && (
          <span className="font-mono text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{winRate}%</span> WR
            <span className="ml-1 text-xs">
              ({stat.wins}V / {stat.losses}D)
            </span>
          </span>
        )}
      </div>

      {stat.masteries.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Unidades más usadas</p>
          <div className="flex flex-wrap gap-3">
            {stat.masteries.slice(0, 3).map((m) => (
              <div key={m.championId} className="flex items-center gap-2">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {m.championImg ? (
                    <Image
                      src={m.championImg}
                      alt={m.championName}
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-lg">
                      🃏
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.championName}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Nv.{m.masteryLevel} · {m.masteryPoints.toLocaleString('es-AR')} pts
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ValTab({ stat }: { stat: GameStat }) {
  return (
    <div className="space-y-2">
      {stat.rankedTier ? (
        <TierBadge tier={stat.rankedTier} rank={stat.rankedRank} lp={stat.rankedLP} />
      ) : (
        <p className="text-sm text-muted-foreground">Cuenta detectada. Rango no disponible.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Los detalles de partidas de Valorant no están disponibles en la API pública.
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
  const orderedStats = GAME_ORDER.map((g) => data.stats.find((s) => s.game === g)).filter(
    Boolean,
  ) as GameStat[];

  const [activeTab, setActiveTab] = useState(orderedStats[0]?.game ?? 'lol');
  const activeStat = orderedStats.find((s) => s.game === activeTab);

  if (orderedStats.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Ningún juego de Riot detectado. Intentá sincronizar de nuevo.
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-[600]">Riot Games</h3>
          <p className="font-mono text-xs text-muted-foreground">
            {data.gameName}
            <span className="opacity-60">#{data.tagLine}</span>
          </p>
        </div>
        {/* Game tabs */}
        <div className="flex gap-1">
          {orderedStats.map((s) => {
            const cfg = GAME_CONFIG[s.game];
            const isActive = s.game === activeTab;
            return (
              <button
                key={s.game}
                onClick={() => setActiveTab(s.game)}
                className={[
                  'rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                ].join(' ')}
              >
                {cfg?.emoji} {cfg?.label ?? s.game}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      {activeStat && (
        <>
          {activeStat.game === 'lol' && <LolTab stat={activeStat} />}
          {activeStat.game === 'tft' && <TftTab stat={activeStat} />}
          {activeStat.game === 'valorant' && <ValTab stat={activeStat} />}
        </>
      )}
    </div>
  );
}
