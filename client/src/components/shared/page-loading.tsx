import { cn } from '@/lib/utils';
import { LoadingSpinner } from '@/components/shared/loading-spinner';

/** Shown while a lazily loaded page downloads. */
export function PageLoading({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div role="status" aria-label="Loading" className={cn('flex items-center justify-center', fullScreen ? 'min-h-screen' : 'h-full min-h-[200px]')}>
      <LoadingSpinner className="text-muted-foreground" />
    </div>
  );
}
