import { useEffect, useRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type Ton = 'ok' | 'warn' | 'danger' | 'info' | 'neutral' | 'earth';
export function Badge({ ton = 'neutral', icon: I, children }: { ton?: Ton; icon?: LucideIcon; children: ReactNode }) {
  return <span className={`badge b-${ton}`}>{I && <I aria-hidden />}{children}</span>;
}
export function Card({ title, icon: I, right, children, className = '' }: { title?: ReactNode; icon?: LucideIcon; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && <div className="card-h"><h2>{I && <I aria-hidden />}{title}</h2>{right}</div>}
      {children}
    </section>
  );
}
export function Segmented<T extends string>({ value, options, onChange, label, big }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string; big?: boolean }) {
  return (
    <div className={`seg ${big ? 'big' : ''}`} role="group" aria-label={label}>
      {options.map((o) => <button type="button" key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.l}</button>)}
    </div>
  );
}
export function Note({ ton = 'info', icon: I, children }: { ton?: 'info' | 'warn' | 'danger'; icon: LucideIcon; children: ReactNode }) {
  // Sürüm 4.48: alttan açılan formlarda Kaydet düğmesi ekranın altına sabit; kırmızı hata mesajı formun sonunda kalıp
  // görünmüyordu (dış test raporu 6, H4). Hata çıkınca (ya da metni değişince) ekran mesaja kaydırılır.
  const ref = useRef<HTMLDivElement>(null);
  const metin = typeof children === 'string' ? children : undefined;
  useEffect(() => {
    const el = ref.current;
    if (ton !== 'danger' || !el || !el.closest('.sheet')) return;
    const id = requestAnimationFrame(() => el.scrollIntoView?.({ block: 'center', behavior: 'smooth' }));
    return () => cancelAnimationFrame(id);
  }, [ton, metin]);
  return <div ref={ref} className={`note ${ton === 'info' ? '' : ton}`}><I aria-hidden /><div>{children}</div></div>;
}
export function EmptyState({ icon: I, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card empty">
      <div className="ei"><I aria-hidden /></div>
      <b>{title}</b>
      {text && <span className="muted">{text}</span>}
      {action}
    </div>
  );
}
export function KV({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return <div className="kv">{rows.map(([k, v], i) => [<div key={'k' + i}>{k}</div>, <div key={'v' + i}>{v}</div>])}</div>;
}
