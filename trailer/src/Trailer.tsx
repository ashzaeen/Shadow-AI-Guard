import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const GREEN = '#17392a';
const ACCENT = '#2f7a5b';
const CREAM = '#f4f2ee';
const FONT = '"Segoe UI", Helvetica, Arial, sans-serif';

/** Fades its scene in and out. */
const Scene: React.FC<{children: React.ReactNode; bg: string; duration: number}> = ({children, bg, duration}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12, duration - 10, duration], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: bg, fontFamily: FONT}}>
      <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

const useRise = (delay = 0) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: {damping: 200}});
  return {opacity: p, transform: `translateY(${(1 - p) * 40}px)`};
};

const Centered: React.FC<{title: string; sub?: string; logo?: boolean}> = ({title, sub, logo}) => {
  const a = useRise(0);
  const b = useRise(10);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 200px', color: '#fff'}}>
      {logo ? <Img src={staticFile('logo.svg')} style={{...a, width: 220, height: 220, marginBottom: 40}} /> : null}
      <div style={{...a, fontSize: 120, fontWeight: 700, lineHeight: 1.1}}>{title}</div>
      {sub ? <div style={{...b, fontSize: 52, marginTop: 36, opacity: 0.85, lineHeight: 1.3}}>{sub}</div> : null}
    </AbsoluteFill>
  );
};

/** Caption on the left, a real screenshot in a window frame on the right. */
const Shot: React.FC<{step: string; title: string; sub: string; src: string; tag: string}> = ({step, title, sub, src, tag}) => {
  const frame = useCurrentFrame();
  const t = useRise(0);
  const s = useRise(8);
  const img = useRise(14);
  const drift = interpolate(frame, [0, 180], [1, 1.03], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 110, top: 150, width: 650, color: GREEN}}>
        <div style={{...t, fontSize: 40, fontWeight: 700, color: ACCENT, letterSpacing: 2}}>{step}</div>
        <div style={{...t, fontSize: 84, fontWeight: 700, lineHeight: 1.08, marginTop: 20}}>{title}</div>
        <div style={{...s, fontSize: 44, lineHeight: 1.35, marginTop: 36, color: '#4a4750'}}>{sub}</div>
      </div>
      <div style={{position: 'absolute', right: 100, top: 160, width: 1030, ...img}}>
        <div style={{transform: `scale(${drift})`, transformOrigin: 'center', borderRadius: 22, overflow: 'hidden', boxShadow: '0 30px 80px rgba(23,57,42,.28)', border: '1px solid #d9d6cf', background: '#fff'}}>
          <div style={{height: 46, background: '#e9e6df', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10}}>
            {['#e5594f', '#e9b23c', '#58b368'].map((c) => (
              <div key={c} style={{width: 14, height: 14, borderRadius: 7, background: c}} />
            ))}
            <div style={{marginLeft: 20, fontSize: 22, color: '#6b6872'}}>{tag}</div>
          </div>
          <div style={{maxHeight: 700, overflow: 'hidden'}}>
            <Img src={staticFile(src)} style={{width: '100%', display: 'block'}} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Row: React.FC<{n: string; title: string; desc: string; delay: number}> = ({n, title, desc, delay}) => {
  const r = useRise(delay);
  return (
    <div style={{...r, display: 'flex', alignItems: 'center', gap: 44, marginTop: 70}}>
      <div style={{width: 120, height: 120, borderRadius: 60, background: GREEN, color: '#fff', fontSize: 64, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{n}</div>
      <div>
        <div style={{fontSize: 62, fontWeight: 700}}>{title}</div>
        <div style={{fontSize: 40, color: '#4a4750', marginTop: 8}}>{desc}</div>
      </div>
    </div>
  );
};

const Install: React.FC = () => {
  const a = useRise(0);
  return (
    <AbsoluteFill style={{padding: '150px 200px', color: GREEN}}>
      <div style={{...a, fontSize: 100, fontWeight: 700}}>Two Steps to Get Started</div>
      <Row n="1" title="Download the Dashboard and Run Setup" desc="Windows: Setup.cmd. Mac and Linux: setup.sh" delay={14} />
      <Row n="2" title="Download the Extension and Load Unpacked" desc="The Setup Guide walks you through it" delay={28} />
    </AbsoluteFill>
  );
};

const scenes: Array<{id: string; frames: number; bg: string; node: React.ReactNode}> = [
  {id: 'title', frames: 120, bg: GREEN, node: <Centered logo title="Shadow AI Guard" sub="Monitor the Data, Not the Person" />},
  {id: 'problem', frames: 120, bg: '#10261c', node: <Centered title="Staff Paste Secrets Into AI Chats" sub="Customer data, API keys and source code can leave in a single paste" />},
  {id: 'redact', frames: 165, bg: CREAM, node: <Shot step="1 of 4" title="Personal Data Is Swapped Out" sub="Checked on your device. The AI only ever sees a placeholder." src="shots/chatgpt-redact.png" tag="chatgpt.com" />},
  {id: 'restore', frames: 165, bg: CREAM, node: <Shot step="2 of 4" title="Answers Are Restored" sub="You see your real values again. Nothing is lost." src="shots/claude-redact.png" tag="claude.ai" />},
  {id: 'block', frames: 165, bg: CREAM, node: <Shot step="3 of 4" title="Secrets Are Blocked" sub="Keys and credentials never leave the browser." src="shots/gemini-block.png" tag="gemini.google.com" />},
  {id: 'dashboard', frames: 165, bg: CREAM, node: <Shot step="4 of 4" title="Admins See Counts, Never Content" sub="Only the type and number are logged. Small groups are hidden." src="shots/dashboard.png" tag="Admin Dashboard" />},
  {id: 'transparency', frames: 150, bg: CREAM, node: <Shot step="Open by Design" title="Employees See What Is Watched" sub="A plain-language page lists exactly what is and is not collected." src="shots/transparency.png" tag="Transparency Page" />},
  {id: 'install', frames: 150, bg: CREAM, node: <Install />},
  {id: 'end', frames: 120, bg: GREEN, node: <Centered logo title="Shadow AI Guard" sub="github.com/ashzaeen/Shadow-AI-Guard" />},
];

export const Trailer: React.FC = () => {
  let from = 0;
  return (
    <AbsoluteFill>
      <Audio src={staticFile('music.mp3')} volume={(f) => 0.4 * interpolate(f, [0, 45, 1230, 1320], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
      {scenes.map((s) => {
        const start = from;
        from += s.frames;
        return (
          <Sequence key={s.id} name={s.id} from={start} durationInFrames={s.frames}>
            <Scene bg={s.bg} duration={s.frames}>
              {s.node}
            </Scene>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
