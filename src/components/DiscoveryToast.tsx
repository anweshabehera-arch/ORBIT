import { CheckCircle2, Trophy, X } from 'lucide-react';
import type { DiscoveryToastEvent } from '../hooks/useDiscoverySystem';

interface DiscoveryToastProps {
  toast: DiscoveryToastEvent | null;
  onDismiss: () => void;
}

export function DiscoveryToast({ toast, onDismiss }: DiscoveryToastProps) {
  if (!toast) return null;

  return (
    <div
      key={toast.seq}
      className="discovery-toast"
      role="status"
      aria-live="polite"
    >
      <div className="discovery-toast-icon" aria-hidden="true">
        {toast.unlockedAchievements.length > 0 ? (
          <Trophy size={18} />
        ) : (
          <CheckCircle2 size={18} />
        )}
      </div>

      <div className="discovery-toast-content">
        <div className="discovery-toast-title">{toast.title}</div>
        <div className="discovery-toast-subtitle">{toast.subtitle}</div>
        {toast.unlockedAchievements.map((ach) => (
          <div key={ach.id} className="discovery-toast-badge">
            Achievement Unlocked: {ach.name}
          </div>
        ))}
      </div>

      <button
        type="button"
        className="discovery-toast-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
