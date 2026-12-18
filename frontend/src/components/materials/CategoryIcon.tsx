import {
  BatteryCharging,
  CircleDot,
  Combine,
  Cpu,
  FileText,
  FlaskConical,
  Hexagon,
  Layers,
  Scissors,
  Sprout,
  Trees,
} from "lucide-react";

const ICON_MAP = {
  Hexagon,
  CircleDot,
  Cpu,
  Layers,
  FileText,
  Trees,
  Scissors,
  Combine,
  Sprout,
  BatteryCharging,
  FlaskConical,
};

export function CategoryIcon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] || Layers;
  return <Icon className={className} />;
}
