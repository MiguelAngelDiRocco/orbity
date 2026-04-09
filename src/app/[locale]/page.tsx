import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { auth } from '@/auth';
import { Button } from '@/components/ui/button';

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (session?.user) redirect(`/${locale}/dashboard`);

  return <LandingPage locale={locale} />;
}

// ─── Feature card data ────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: '⭐',
    title: 'XP y Niveles',
    desc: 'Ganás experiencia por todo. Subís de nivel y desbloqueás títulos exclusivos.',
  },
  {
    icon: '🎖️',
    title: '+55 Logros',
    desc: 'Desbloqueás logros por completar juegos, ver series, mantener rachas y más.',
  },
  {
    icon: '🏆',
    title: 'Rankings',
    desc: 'Competís con amigos en rankings privados semanales, mensuales e históricos.',
  },
  {
    icon: '🔥',
    title: 'Rachas Diarias',
    desc: 'Mantenés tu racha activa cada día. Bonificaciones de XP por rachas largas.',
  },
  {
    icon: '👥',
    title: 'Social',
    desc: 'Amigos, perfiles públicos y feed de actividad. Ves qué juegan o miran.',
  },
  {
    icon: '🎮',
    title: 'Steam Sync',
    desc: 'Importás tu biblioteca y horas automáticamente desde Steam.',
  },
  {
    icon: '🎲',
    title: 'Randomizer',
    desc: '¿No sabés qué ver? El randomizer elige por vos con tus propios filtros.',
  },
  {
    icon: '📈',
    title: 'Estadísticas',
    desc: 'Calendario de actividad y análisis detallado de tu consumo multimedia.',
  },
  {
    icon: '📊',
    title: 'Seguimiento Detallado',
    desc: 'Valorás episodios individualmente y controlás horas en tiempo real.',
  },
] as const;

// ─── Page component ───────────────────────────────────────────────────────────

function LandingPage({ locale }: { locale: string }) {
  return (
    <div className="flex-1 overflow-y-auto pb-16 lg:pb-0">
      {/* ── 1. HERO ──────────────────────────────────────────────────────── */}
      <section className="flex min-h-[calc(100vh-0px)] items-center border-b border-border py-16 lg:py-0">
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[3fr_2fr]">
            {/* Left */}
            <div className="space-y-7">
              {/* Badge pill */}
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                style={{
                  borderColor: 'var(--color-amber-border)',
                  backgroundColor: 'var(--color-amber-muted)',
                  color: 'var(--color-amber)',
                }}
              >
                <span>·</span> Tu progreso multimedia, gamificado
              </span>

              {/* Headline */}
              <h1 className="font-display text-[2.5rem] font-[800] leading-[1.05] tracking-tight lg:text-[4rem]">
                Registrá tus horas de juego, seguí tus series y ganá{' '}
                <span style={{ color: 'var(--color-amber)' }}>XP</span> por todo
              </h1>

              {/* Subtitle */}
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                Trackea videojuegos, series y películas. Niveles, logros, rachas y rankings con
                amigos.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href={`/${locale}/register`}>Crear cuenta</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href={`/${locale}/login`}>Iniciar sesión</Link>
                </Button>
              </div>

              {/* Checks */}
              <ul className="space-y-1.5">
                {['+55 logros desbloqueables', 'Sync con Steam', 'Rankings con amigos'].map(
                  (item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <span style={{ color: 'var(--color-amber)' }}>✓</span>
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* Right: mock profile card */}
            <div className="hidden lg:block">
              <div
                className="rotate-1 rounded-xl border p-6"
                style={{
                  borderColor: 'hsl(var(--border))',
                  backgroundColor: 'hsl(var(--card))',
                  boxShadow: 'var(--shadow-accent)',
                }}
              >
                {/* Avatar + name */}
                <div className="mb-5 flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-2xl"
                    style={{ backgroundColor: 'var(--color-amber-muted)' }}
                  >
                    🎮
                  </div>
                  <div>
                    <p className="font-display text-base font-[600]">OrbitaMaster</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      Nivel 42 · Maestro Digital
                    </p>
                  </div>
                </div>

                {/* XP bar */}
                <div className="mb-5">
                  <div className="mb-1 flex justify-between">
                    <span className="font-mono text-xs text-muted-foreground">XP</span>
                    <span className="font-mono text-xs" style={{ color: 'var(--color-amber)' }}>
                      18 420 / 20 000
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: '92%', backgroundColor: 'var(--color-amber)' }}
                    />
                  </div>
                </div>

                {/* Stats */}
                <div className="mb-5 grid grid-cols-2 gap-3">
                  {[
                    { icon: '🔥', value: '28', label: 'Racha' },
                    { icon: '📺', value: '342', label: 'Episodios' },
                    { icon: '⏱', value: '156h', label: 'Jugadas' },
                    { icon: '👥', value: '12', label: 'Amigos' },
                  ].map(({ icon, value, label }) => (
                    <div
                      key={label}
                      className="rounded-md p-2.5"
                      style={{ backgroundColor: 'hsl(var(--muted))' }}
                    >
                      <p className="font-mono text-lg font-medium leading-none">
                        {value} {icon}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Achievement badges */}
                <div className="flex flex-wrap gap-2">
                  {['🏆 Maratonista', '🔥 Racha x28', '⭐ 55 Logros'].map((badge) => (
                    <span
                      key={badge}
                      className="rounded-full border px-2.5 py-1 font-mono text-[11px]"
                      style={{
                        borderColor: 'var(--color-amber-border)',
                        color: 'var(--color-amber)',
                        backgroundColor: 'var(--color-amber-muted)',
                      }}
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. QUÉ PODÉS TRACKEAR ────────────────────────────────────────── */}
      <section className="border-b border-border py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-12 text-center font-display text-3xl font-[700] tracking-tight">
            ¿Qué podés trackear?
          </h2>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Videojuegos */}
            <div
              className="rounded-xl border border-l-2 p-6"
              style={{
                borderColor: 'hsl(var(--border))',
                borderLeftColor: 'var(--color-amber)',
                backgroundColor: 'hsl(var(--card))',
              }}
            >
              <div className="mb-4 text-4xl">🎮</div>
              <h3 className="mb-2 font-display text-xl font-[600]">Videojuegos</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Timer en tiempo real, sync con Steam, catálogo IGDB completo.
              </p>
              <div className="flex flex-wrap gap-2">
                {['+40 XP completar', '+10 XP/hora'].map((b) => (
                  <span
                    key={b}
                    className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: 'rgba(74, 222, 128, 0.1)',
                      color: 'var(--color-success)',
                    }}
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>

            {/* Series */}
            <div
              className="rounded-xl border border-l-2 p-6"
              style={{
                borderColor: 'hsl(var(--border))',
                borderLeftColor: 'var(--color-teal)',
                backgroundColor: 'hsl(var(--card))',
              }}
            >
              <div className="mb-4 text-4xl">📺</div>
              <h3 className="mb-2 font-display text-xl font-[600]">Series</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Episodio a episodio, valoraciones individuales, temporadas completas.
              </p>
              <div className="flex flex-wrap gap-2">
                {['+7 XP/episodio', '+12 XP/temp.'].map((b) => (
                  <span
                    key={b}
                    className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--color-teal-muted)',
                      color: 'var(--color-teal)',
                    }}
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>

            {/* Películas */}
            <div
              className="rounded-xl border border-l-2 p-6"
              style={{
                borderColor: 'hsl(var(--border))',
                borderLeftColor: 'var(--color-amber)',
                backgroundColor: 'hsl(var(--card))',
              }}
            >
              <div className="mb-4 text-4xl">🎬</div>
              <h3 className="mb-2 font-display text-xl font-[600]">Películas</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Rewatches, valoraciones, catálogo TMDB completo.
              </p>
              <div className="flex flex-wrap gap-2">
                {['+12 XP/película', '+6 XP rewatch'].map((b) => (
                  <span
                    key={b}
                    className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--color-amber-muted)',
                      color: 'var(--color-amber)',
                    }}
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. NO ES SOLO TRACKEAR ───────────────────────────────────────── */}
      <section
        className="border-b border-border py-20"
        style={{ backgroundColor: 'hsl(var(--card))' }}
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 text-center">
            <h2 className="mb-3 font-display text-3xl font-[700] tracking-tight">
              No es solo trackear, es jugar
            </h2>
            <p className="text-muted-foreground">
              Un sistema de gamificación completo para tu vida multimedia.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border p-5 transition-all duration-200 hover:-translate-y-0.5"
                style={{
                  borderColor: 'hsl(var(--border))',
                  backgroundColor: 'hsl(var(--background))',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-amber-border)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'hsl(var(--border))';
                }}
              >
                <div className="mb-3 text-[2rem] leading-none">{icon}</div>
                <h3 className="mb-1.5 font-display text-base font-[600]">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. TRES PASOS ────────────────────────────────────────────────── */}
      <section className="border-b border-border py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-16 text-center font-display text-3xl font-[700] tracking-tight">
            Empezá en 3 pasos
          </h2>

          <div className="relative grid gap-8 lg:grid-cols-3">
            {/* Connector lines — desktop only */}
            <div
              className="absolute left-1/3 right-1/3 top-8 hidden border-t border-dashed border-border lg:block"
              aria-hidden="true"
            />

            {[
              {
                num: '01',
                icon: '📝',
                title: 'Creá tu cuenta',
                desc: '30 segundos. Sincronizá Steam o empezá desde el catálogo.',
              },
              {
                num: '02',
                icon: '⚡',
                title: 'Trackeá y ganá XP',
                desc: 'Marcá episodios, registrá películas, usá el timer. Cada acción suma XP.',
              },
              {
                num: '03',
                icon: '🏆',
                title: 'Subí de nivel',
                desc: 'Logros, rankings, personalización. Presumí tu progreso.',
              },
            ].map(({ num, icon, title, desc }) => (
              <div
                key={num}
                className="flex flex-col items-start gap-3 lg:items-center lg:text-center"
              >
                <span
                  className="font-mono text-5xl font-medium leading-none tabular-nums"
                  style={{ color: 'var(--color-amber)' }}
                >
                  {num}
                </span>
                <div className="text-2xl">{icon}</div>
                <h3 className="font-display text-lg font-[600]">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. CTA FINAL ─────────────────────────────────────────────────── */}
      <section className="py-24" style={{ backgroundColor: 'hsl(var(--card))' }}>
        <div className="mx-auto max-w-6xl px-6 text-center">
          <div className="mb-6 text-5xl">🚀</div>
          <h2 className="mb-4 font-display text-4xl font-[700] tracking-tight">
            Empezá tu aventura hoy
          </h2>
          <p className="mx-auto mb-8 max-w-md text-lg text-muted-foreground">
            Todo lo que ves y jugás puede darte XP. No pierdas ni uno más.
          </p>
          <Button size="lg" asChild className="px-10">
            <Link href={`/${locale}/register`}>Crear cuenta</Link>
          </Button>
          <p className="mt-4 text-sm text-muted-foreground">
            Registro en 30 segundos. Sin complicaciones.
          </p>
        </div>
      </section>
    </div>
  );
}
