import {
  Apple,
  Bed,
  BookOpen,
  Brain,
  Briefcase,
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Languages,
  Moon,
  Music,
  PenLine,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sunrise,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { AreaId, Habit } from "./defaults";

/** Icon keys stored on habits. Keys are persisted, so never rename one. */
export const HABIT_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  sunrise: { icon: Sunrise, label: "Sunrise" },
  moon: { icon: Moon, label: "Moon" },
  book: { icon: BookOpen, label: "Book" },
  dumbbell: { icon: Dumbbell, label: "Workout" },
  snowflake: { icon: Snowflake, label: "Cold" },
  brain: { icon: Brain, label: "Focus" },
  languages: { icon: Languages, label: "Language" },
  shield: { icon: ShieldCheck, label: "Shield" },
  droplets: { icon: Droplets, label: "Water" },
  apple: { icon: Apple, label: "Food" },
  bed: { icon: Bed, label: "Sleep" },
  footprints: { icon: Footprints, label: "Walk" },
  heart: { icon: Heart, label: "Health" },
  coffee: { icon: Coffee, label: "Coffee" },
  pen: { icon: PenLine, label: "Write" },
  briefcase: { icon: Briefcase, label: "Work" },
  music: { icon: Music, label: "Music" },
  clock: { icon: Clock, label: "Time" },
  target: { icon: Target, label: "Target" },
  flame: { icon: Flame, label: "Streak" },
  sparkles: { icon: Sparkles, label: "Sparkles" },
  check: { icon: CheckCircle2, label: "Check" },
};

export const HABIT_ICON_KEYS = Object.keys(HABIT_ICONS);

// Habits saved before icons existed get one from their default id, then from their area.
const BY_ID: Record<string, string> = {
  fajr: "sunrise",
  prayers: "moon",
  quran: "book",
  workout: "dumbbell",
  cold: "snowflake",
  deepwork: "brain",
  english: "languages",
  clean: "shield",
};
const BY_AREA: Record<AreaId, string> = {
  din: "moon",
  body: "dumbbell",
  english: "languages",
  money: "briefcase",
  skill: "brain",
  discipline: "shield",
};

export const habitIconKey = (h: Habit) => (h.icon && HABIT_ICONS[h.icon] ? h.icon : (BY_ID[h.id] ?? BY_AREA[h.area] ?? "check"));

export function HabitIcon({ habit, size = 16 }: { habit: Habit; size?: number }) {
  const Icon = HABIT_ICONS[habitIconKey(habit)].icon;
  return <Icon size={size} aria-hidden="true" />;
}
