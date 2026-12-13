import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#161B24] px-3.5 py-2 text-[12px] text-[#E6EDF3] shadow-2xl"
    >
      <Check className="h-3.5 w-3.5 text-[#34D399]" />
      <span className="font-mono">{message}</span>
    </div>
  );
}
