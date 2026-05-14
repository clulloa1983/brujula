import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-16 text-center",
        className
      )}
    >
      {icon && (
        <div className="text-muted-foreground/40">{icon}</div>
      )}
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* Ilustración SVG minimalista para inbox */
export function InboxIllustration({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 80"
      fill="none"
      className={cn("w-24 h-16", className)}
    >
      <rect x="10" y="20" width="100" height="50" rx="6" className="fill-muted stroke-border" strokeWidth="1.5" />
      <path d="M10 35 L40 52 L60 42 L80 52 L110 35" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="60" cy="14" r="10" className="fill-muted stroke-border" strokeWidth="1.5" />
      <path d="M56 14 L59 17 L65 11" className="stroke-muted-foreground" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CalendarIllustration({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 80 80"
      fill="none"
      className={cn("w-20 h-20", className)}
    >
      <rect x="8" y="16" width="64" height="56" rx="6" className="fill-muted stroke-border" strokeWidth="1.5" />
      <rect x="8" y="16" width="64" height="18" rx="6" className="fill-muted-foreground/10 stroke-border" strokeWidth="1.5" />
      <line x1="24" y1="8" x2="24" y2="24" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="56" y1="8" x2="56" y2="24" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      {[0,1,2,3,4,5].map((i) => (
        <circle key={i} cx={20 + (i % 5) * 12} cy={46 + Math.floor(i / 5) * 12} r="3" className="fill-muted-foreground/30" />
      ))}
    </svg>
  );
}

export function NotesIllustration({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 80 80"
      fill="none"
      className={cn("w-20 h-20", className)}
    >
      <rect x="16" y="8" width="48" height="64" rx="4" className="fill-muted stroke-border" strokeWidth="1.5" />
      <line x1="26" y1="28" x2="54" y2="28" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="26" y1="38" x2="54" y2="38" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="26" y1="48" x2="42" y2="48" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
