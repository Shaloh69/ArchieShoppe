'use client';

/**
 * Phase 1 deliverable — the design-system reference page.
 *
 * Every token and primitive the beige system defines, rendered in one place so Phase 2 can
 * be signed off against something real rather than against a description. Mounted in the
 * shop app only; the tokens are shared, so rendering them three times would prove nothing
 * extra and give three things to keep in sync.
 *
 * Route: /design-system
 *
 * Deliberately written with inline styles reading CSS custom properties rather than
 * Tailwind utilities. This page has to show what the TOKENS are, so it must fail if a
 * token is missing — a utility class would silently fall back and hide the problem.
 */

import * as React from 'react';
import { AnimatedBackground, StatusPill, LOCKER_STATUS_TOKENS } from '@unithrift/design-system/react';
import type { LockerStatus } from '@unithrift/design-system/react';

const RAMPS = ['terracotta', 'sage', 'amber', 'brick', 'teal', 'plum'] as const;
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

const TYPE_SCALE = [
  ['--text-5xl', '60px', 'Kiosk hero only'],
  ['--text-4xl', '48px', 'Hero'],
  ['--text-3xl', '36px', 'Page title'],
  ['--text-2xl', '28px', 'Section heading'],
  ['--text-xl', '22px', 'Card title'],
  ['--text-lg', '18px', 'Lead paragraph'],
  ['--text-base', '16px', 'Body'],
  ['--text-sm', '14px', 'Secondary, labels'],
  ['--text-xs', '12px', 'Timestamps, table meta'],
] as const;

const SPACING = [
  ['--space-tight', '8px', 'Inside chips, icon gaps'],
  ['--space-snug', '12px', 'Compact list rows'],
  ['--space-base', '16px', 'Default padding'],
  ['--space-roomy', '24px', 'Card padding'],
  ['--space-section', '40px', 'Between page sections'],
  ['--space-page', '64px', 'Page top/bottom'],
] as const;

const RADII = [
  ['--radius-sm', '6px', 'Inputs, small chips'],
  ['--radius-md', '10px', 'Buttons'],
  ['--radius-lg', '14px', 'Cards'],
  ['--radius-xl', '20px', 'Panels, modals'],
  ['--radius-2xl', '28px', 'Kiosk touch targets'],
  ['--radius-full', 'pill', 'Pills, avatars'],
] as const;

const SHADOWS = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 'var(--space-section)' }}>
      <h2
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-2xl)',
          lineHeight: 'var(--leading-snug)',
          color: 'var(--color-ink)',
          marginBottom: note ? '0.25rem' : 'var(--space-base)',
        }}
      >
        {title}
      </h2>
      {note && (
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--color-ink-muted)',
            marginBottom: 'var(--space-base)',
            maxWidth: '62ch',
            lineHeight: 'var(--leading-normal)',
          }}
        >
          {note}
        </p>
      )}
      {children}
    </section>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-roomy)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {children}
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <AnimatedBackground />

      <main
        style={{
          minHeight: '100vh',
          background: 'var(--color-canvas)',
          color: 'var(--color-ink)',
          fontFamily: 'var(--font-sans)',
          padding: 'var(--space-page) var(--space-roomy)',
        }}
      >
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <header style={{ marginBottom: 'var(--space-section)' }}>
            <p
              style={{
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                textTransform: 'uppercase',
                color: 'var(--color-accent-strong)',
                marginBottom: '0.5rem',
              }}
            >
              UniThrift · Phase 1
            </p>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-4xl)',
                lineHeight: 'var(--leading-tight)',
                letterSpacing: 'var(--tracking-tight)',
                marginBottom: '0.75rem',
              }}
            >
              The beige system
            </h1>
            <p
              style={{
                fontSize: 'var(--text-lg)',
                color: 'var(--color-ink-muted)',
                maxWidth: '68ch',
                lineHeight: 'var(--leading-normal)',
              }}
            >
              Every token and primitive, in one place. Values are generated and
              contrast-gated by <code>packages/design-system/build-palette.py</code>, which
              refuses to emit a palette that fails WCAG AA. The background behind this page
              is the real <code>&lt;AnimatedBackground /&gt;</code> at its ambient 6% ceiling.
            </p>
          </header>

          {/* ─── Ramps ─────────────────────────────────────────────────────── */}
          <Section
            title="Colour ramps"
            note="Six hues, eleven steps each, interpolated through CIELAB rather than sRGB so the midtones keep their hue instead of going muddy. Two rules matter in practice: solid buttons fill with 700 (not the 600 brand step, which cannot carry white body text), and amber text uses 800 because amber is the lightest hue in the system."
          >
            <Card>
              {RAMPS.map((ramp) => (
                <div key={ramp} style={{ marginBottom: 'var(--space-base)' }}>
                  <div
                    style={{
                      fontSize: 'var(--text-sm)',
                      fontWeight: 500,
                      marginBottom: '0.375rem',
                      textTransform: 'capitalize',
                    }}
                  >
                    {ramp}
                  </div>
                  <div style={{ display: 'flex', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                    {STEPS.map((step) => (
                      <div
                        key={step}
                        title={`--color-${ramp}-${step}`}
                        style={{
                          flex: 1,
                          height: 44,
                          background: `var(--color-${ramp}-${step})`,
                          display: 'flex',
                          alignItems: 'flex-end',
                          justifyContent: 'center',
                          paddingBottom: 2,
                          fontSize: 9,
                          color: step >= 500 ? 'rgba(255,255,255,0.8)' : 'var(--color-ink-muted)',
                        }}
                      >
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </Card>
          </Section>

          {/* ─── Neutrals ──────────────────────────────────────────────────── */}
          <Section
            title="Neutrals and ink"
            note="ink-faint is deliberately below AA. It exists for decoration — dividing dots, watermarks — and must never carry text. ink-soft clears 3:1 only, so it is for large text."
          >
            <Card>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-base)' }}>
                {[
                  ['--color-canvas', 'Page background'],
                  ['--color-canvas-alt', 'Section background'],
                  ['--color-surface', 'Cards'],
                  ['--color-surface-sunk', 'Wells, empty slots'],
                  ['--color-border-subtle', 'Decorative dividers'],
                  ['--color-border-strong', 'Interactive boundaries (3:1)'],
                  ['--color-ink', 'Body text'],
                  ['--color-ink-muted', 'Secondary text'],
                  ['--color-ink-soft', 'Large text only'],
                  ['--color-ink-faint', 'Decorative only — NOT AA'],
                ].map(([token, use]) => (
                  <div key={token}>
                    <div
                      style={{
                        height: 48,
                        borderRadius: 'var(--radius-sm)',
                        background: `var(${token})`,
                        border: '1px solid var(--color-border-subtle)',
                        marginBottom: '0.375rem',
                      }}
                    />
                    <code style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink)' }}>{token}</code>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{use}</div>
                  </div>
                ))}
              </div>
            </Card>
          </Section>

          {/* ─── Type ──────────────────────────────────────────────────────── */}
          <Section
            title="Typography"
            note="Fraunces for display, Inter for body and UI. The scale is a 1.25 major third; every size is a token so no component reaches for text-[19px]. The kiosk multiplies all of this by 1.35 via data-surface='kiosk' rather than defining a second scale."
          >
            <Card>
              {TYPE_SCALE.map(([token, px, use]) => (
                <div
                  key={token}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 'var(--space-base)',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--color-border-subtle)',
                  }}
                >
                  <code style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', width: 110, flexShrink: 0 }}>
                    {token}
                  </code>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)', width: 48, flexShrink: 0 }}>
                    {px}
                  </span>
                  <span
                    style={{
                      fontSize: `var(${token})`,
                      fontFamily: token === '--text-4xl' || token === '--text-5xl' || token === '--text-3xl'
                        ? 'var(--font-display)'
                        : 'var(--font-sans)',
                      lineHeight: 'var(--leading-snug)',
                      flex: 1,
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Thrifted, verified, collected
                  </span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', flexShrink: 0 }}>{use}</span>
                </div>
              ))}
            </Card>
          </Section>

          {/* ─── Buttons ───────────────────────────────────────────────────── */}
          <Section
            title="Buttons"
            note="Four variants, no per-page one-offs. Primary fills with terracotta-700 rather than the 600 brand step: white body text on 600 reaches only 4.08:1, short of AA."
          >
            <Card>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-snug)', alignItems: 'center' }}>
                <button style={btn({ bg: 'var(--color-accent-strong)', fg: '#fff' })}>Primary</button>
                <button style={btn({ bg: 'var(--color-accent-soft)', fg: 'var(--color-accent-soft-ink)' })}>Secondary</button>
                <button style={btn({ bg: 'transparent', fg: 'var(--color-ink-muted)', border: true })}>Ghost</button>
                <button style={btn({ bg: 'var(--color-danger)', fg: '#fff' })}>Destructive</button>
                <button style={{ ...btn({ bg: 'var(--color-accent-strong)', fg: '#fff' }), opacity: 0.45, cursor: 'not-allowed' }}>
                  Disabled
                </button>
              </div>
            </Card>
          </Section>

          {/* ─── Locker status ─────────────────────────────────────────────── */}
          <Section
            title="Locker status pills"
            note="The six states in the real Prisma LockerStatus enum — including ERROR, which Analyzation.md §9 never documented. Colour is never the only signal: every pill is labelled, and the dot is decoration on top. Phase 2's admin grid and Phase 3's animated transition both build on this mapping."
          >
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-snug)' }}>
                {(Object.keys(LOCKER_STATUS_TOKENS) as LockerStatus[]).map((status) => (
                  <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-base)' }}>
                    <code style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', width: 130, flexShrink: 0 }}>
                      {status}
                    </code>
                    <StatusPill status={status} showDescription />
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 'var(--space-base)', display: 'flex', gap: 'var(--space-snug)', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>Sizes:</span>
                <StatusPill status="OCCUPIED" size="sm" />
                <StatusPill status="OCCUPIED" size="md" />
                <StatusPill status="OCCUPIED" size="lg" />
              </div>
            </Card>
          </Section>

          {/* ─── Spacing / radius / elevation ──────────────────────────────── */}
          <Section title="Spacing, radius, elevation">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-base)' }}>
              <Card>
                <h3 style={h3()}>Spacing</h3>
                {SPACING.map(([token, px, use]) => (
                  <div key={token} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <div style={{ width: `var(${token})`, height: 14, background: 'var(--color-accent)', borderRadius: 2, flexShrink: 0 }} />
                    <code style={{ fontSize: 'var(--text-xs)' }}>{token}</code>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{px} · {use}</span>
                  </div>
                ))}
              </Card>

              <Card>
                <h3 style={h3()}>Radius</h3>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginBottom: '0.75rem' }}>
                  Nothing uses a 0–2px corner. The warm, tactile feel wants softer edges than a dashboard.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                  {RADII.map(([token, px]) => (
                    <div key={token} style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: `var(${token})`,
                          background: 'var(--color-accent-soft)',
                          border: '1px solid var(--color-terracotta-300)',
                        }}
                      />
                      <div style={{ fontSize: 9, color: 'var(--color-ink-muted)', marginTop: 3 }}>{px}</div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <h3 style={h3()}>Elevation</h3>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginBottom: '0.75rem' }}>
                  Shadows are tinted toward ink, never pure black — a #000 shadow reads grey and cold on beige and
                  undoes the palette.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-base)' }}>
                  {SHADOWS.map((s) => (
                    <div key={s} style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 'var(--radius-lg)',
                          background: 'var(--color-surface)',
                          boxShadow: `var(--shadow-${s})`,
                        }}
                      />
                      <div style={{ fontSize: 9, color: 'var(--color-ink-muted)', marginTop: 6 }}>{s}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </Section>

          {/* ─── Chart colours ─────────────────────────────────────────────── */}
          <Section
            title="Chart colours"
            note="Ordered for categorical use — adjacent entries stay distinguishable, and the first three carry the most weight. ADMIN-METRICS.md §4 also asks the classification histogram to use success/warning/danger meaningfully rather than decoratively, which the status tokens above cover."
          >
            <Card>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} style={{ flex: 1 }}>
                    <div style={{ height: 56, background: `var(--color-viz-${n})`, borderRadius: 'var(--radius-sm)' }} />
                    <div style={{ fontSize: 9, color: 'var(--color-ink-muted)', marginTop: 4, textAlign: 'center' }}>
                      viz-{n}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </Section>

          <footer style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)', borderTop: '1px solid var(--color-border-subtle)', paddingTop: 'var(--space-base)' }}>
            Tokens: <code>packages/design-system/theme.css</code> · Generator and WCAG gate:{' '}
            <code>packages/design-system/build-palette.py</code> · Written up in{' '}
            <code>docs/DESIGN-SYSTEM.md</code>
          </footer>
        </div>
      </main>
    </>
  );
}

function h3(): React.CSSProperties {
  return {
    fontFamily: 'var(--font-display)',
    fontSize: 'var(--text-xl)',
    marginBottom: '0.5rem',
    color: 'var(--color-ink)',
  };
}

function btn({ bg, fg, border }: { bg: string; fg: string; border?: boolean }): React.CSSProperties {
  return {
    background: bg,
    color: fg,
    border: border ? '1px solid var(--color-border-strong)' : '1px solid transparent',
    borderRadius: 'var(--radius-md)',
    padding: '0.625rem 1.125rem',
    fontSize: 'var(--text-sm)',
    fontWeight: 500,
    fontFamily: 'var(--font-sans)',
    cursor: 'pointer',
    transition: 'background-color var(--duration-fast) var(--ease-out-soft)',
  };
}
