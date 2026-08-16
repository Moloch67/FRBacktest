/**
 * App icons, powered by Lucide (lucide-react).
 * Single mapping point so every icon in the app can be restyled at once.
 */
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Flag,
  Flame,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Pause,
  Play,
  Plus,
  Radar,
  Save,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'

const PATHS: Record<string, LucideIcon> = {
  play: Play,
  pause: Pause,
  skipBack: ChevronLeft,
  skipForward: ChevronRight,
  rewind: TrendingDown,

  replay: Activity,
  journal: BookOpen,
  stats: BarChart3,
  dashboard: LayoutDashboard,
  home: Home,
  challenge: ShieldCheck,
  admin: SlidersHorizontal,

  lock: Lock,
  trash: Trash2,
  close: X,
  check: Check,
  plus: Plus,
  search: Search,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  clock: Clock,
  logout: LogOut,
  save: Save,
  star: Star,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  arrowUpRight: ArrowUpRight,
  arrowDownRight: ArrowDownRight,
  trendUp: TrendingUp,
  trendDown: TrendingDown,
  alert: AlertCircle,
  flag: Flag,
  trophy: Trophy,
  radar: Radar,
  briefcase: Briefcase,
  bell: Bell,
  sparkles: Sparkles,
  target: Target,
  flame: Flame,
  download: Download,
  user: User,
  settings: Settings,
}

export type IconName = keyof typeof PATHS

interface Props {
  name: IconName
  size?: number
  className?: string
  /** Star and check read better filled when they represent an "on" state. */
  filled?: boolean
}

export default function Icon({ name, size = 16, className, filled }: Props) {
  const Cmp = PATHS[name]
  return (
    <Cmp
      className={className}
      size={size}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
      focusable="false"
    />
  )
}
