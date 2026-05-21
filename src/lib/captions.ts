// Caption templates per section 12.1. Personalised by humor_style later.
import type { Mood } from "./mood";

const TEMPLATES: Record<Mood, string[]> = {
  heroic: [
    "Suspiciously athletic behavior detected.",
    "This activity has main character energy.",
    "The legs understood the assignment.",
  ],
  suffering: [
    "Your legs have submitted a resignation letter.",
    "Started as exercise. Ended as survival.",
    "This was not a workout. This was a negotiation.",
  ],
  chaotic: [
    "Your pacing strategy was hope and panic.",
    "A beautiful disaster in motion.",
    "The splits said: plot twist.",
  ],
  lazy: [
    "You opened Strava. That counts.",
    "Minimum effort. Maximum documentation.",
    "A bold contribution to the training log.",
  ],
  unhinged: [
    "Mentally unstable, but disciplined.",
    "This activity was scheduled by a raccoon.",
    "Nobody normal starts at this hour.",
  ],
  recovery: [
    "Easy run, allegedly.",
    "Zone 2, emotionally Zone 5.",
    "A gentle reminder that rest days exist.",
  ],
  humble_brag: [
    "Pretending this was easy. It was not.",
    "Suspiciously fast. Suspiciously humble.",
  ],
  bonked: [
    "Started strong. Finished as a cautionary tale.",
    "The wall said hello.",
    "Pace, meet collapse.",
  ],
};

export function generateCaption(mood: Mood): string {
  const list = TEMPLATES[mood] ?? TEMPLATES.recovery;
  return list[Math.floor(Math.random() * list.length)];
}
