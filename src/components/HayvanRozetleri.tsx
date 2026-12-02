import { Baby, CircleCheck, CircleDashed, CircleX, ClipboardCheck, Dna, Flame, HeartPulse, Milk, Moon, Pill, Scale, Sprout, Star, Tag, TriangleAlert, type LucideIcon } from 'lucide-react';
import { rozetler, type Rozet } from '../domain/rozet';
import type { Hayvan } from '../domain/types';
import { Badge } from './ui';

const IK: Record<Rozet['ikon'], LucideIcon> = { alert: TriangleAlert, pill: Pill, pulse: HeartPulse, check: CircleCheck, dna: Dna, clip: ClipboardCheck, moon: Moon, sprout: Sprout, flame: Flame, dashed: CircleDashed, milk: Milk, baby: Baby, tag: Tag, star: Star, scale: Scale, x: CircleX };
export function HayvanRozetleri({ a, hepsi }: { a: Hayvan; hepsi?: boolean }) {
  return <div className="badges">{rozetler(a, hepsi).map((r, i) => <Badge key={i} ton={r.ton} icon={IK[r.ikon]}>{r.metin}</Badge>)}</div>;
}
