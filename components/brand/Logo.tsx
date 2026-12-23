import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
} as const;

export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn(sizeMap[size], 'shrink-0')}
      >
        <rect width="32" height="32" rx="8" fill="#1E1B4B" />
        <path
          d="M9 11.5C9 10.1193 10.1193 9 11.5 9H15V12.5C15 13.8807 16.1193 15 17.5 15H21V20.5C21 21.8807 19.8807 23 18.5 23H11.5C10.1193 23 9 21.8807 9 20.5V11.5Z"
          fill="#6366F1"
        />
        <circle cx="20.5" cy="11.5" r="3.5" fill="#10B981" />
      </svg>
      {showWordmark && (
        <span className="font-semibold tracking-tight text-foreground text-lg">
          {BRAND.name}
        </span>
      )}
    </div>
  );
}
