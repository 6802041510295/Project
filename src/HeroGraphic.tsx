import { ChartNoAxesColumnIncreasing, ClipboardCheck, FlaskConical, GitFork, Play, ShoppingCart } from 'lucide-react';
import heroArt from './assets/data-mining-hero.webp';

export function HeroGraphic() {
  return <img className="hero-art" src={heroArt} alt="" aria-hidden="true" fetchPriority="high"/>;
}

export function CourseArt({ index }: { index: number }) {
  if (index === 0) return <span className="course-art database-art" aria-hidden="true"><i/><i/><i/></span>;
  if (index === 1) return <span className="course-art columns-art" aria-hidden="true"><i/><i/><i/></span>;
  if (index === 3) return <span className="course-art clusters-art" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></span>;
  const Icon = index === 2 ? GitFork : ShoppingCart;
  return <span className={`course-art solid-art art-${index}`} aria-hidden="true"><Icon strokeWidth={2.75}/></span>;
}

export function FeatureArt({ kind }: { kind: 'lab' | 'video' | 'quiz' }) {
  const Icon = kind === 'lab' ? ChartNoAxesColumnIncreasing : kind === 'video' ? Play : ClipboardCheck;
  return <span className={`feature-art feature-art-${kind}`} aria-hidden="true"><Icon size={41} strokeWidth={2}/></span>;
}

export const featureIcons = { lab: FlaskConical, video: Play, quiz: ClipboardCheck };
