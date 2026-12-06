import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export default function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <PublicLayout currentPath="/404" onNavigate={onNavigate}>
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <div className="rounded-md border border-[#27272A] bg-[#111113] px-3 py-1 font-mono text-xs text-zinc-400">
          404
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-7 flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/app/brand-kit')}
            className="rounded-md border border-[#27272A] bg-[#111113] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            Open Workspace
          </button>
        </div>
      </section>
    </PublicLayout>
  );
}
