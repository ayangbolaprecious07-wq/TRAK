import {
  Calendar,
  ChevronRight,
  FileBarChart2,
  FolderOpen,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';

const MORE_ITEMS = [
  {
    to: '/supervisors',
    title: 'Supervisors',
    subtitle: 'Industrial and school supervisor contacts',
    icon: Users,
  },
  {
    to: '/documents',
    title: 'Documents & Resources',
    subtitle: 'Letters, SIWES PDFs, and image uploads',
    icon: FolderOpen,
  },
  {
    to: '/reports',
    title: 'Reports',
    subtitle: 'Weekly, monthly, and final internship reports',
    icon: FileBarChart2,
  },
  {
    to: '/calendar',
    title: 'Calendar',
    subtitle: 'Monthly view of logbook, attendance, and tasks',
    icon: Calendar,
  },
  {
    to: '/ai-assistant',
    title: 'Gemini AI Studio',
    subtitle: 'Grammar improvement & technical writing assistance',
    icon: Sparkles,
  },
] as const;

export function MoreMenuPage() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--ih-text-secondary)]">
        Your supervisors, documents, reports, calendar, and writing tools.
      </p>

      <div className="space-y-3">
        {MORE_ITEMS.map(({ to, title, subtitle, icon: Icon }) => (
          <Link key={to} to={to} className="block">
            <Card className="flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--ih-primary)] text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ih-text)]">
                    {title}
                  </h2>
                  <p className="text-xs text-[var(--ih-text-secondary)]">
                    {subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ih-text-muted)]" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}