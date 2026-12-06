import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  useSitePreferences,
  type TranslationKey,
} from '../providers/SitePreferencesProvider';

interface ModuleSubsectionBandProps {
  threadSteps: Array<{ step: string; title: string; detail: string }>;
  elements: Array<{ label: string; token: string; role: string }>;
  specs: Array<{ label: string; value: string }>;
}

export function ModuleSubsectionBand({
  threadSteps,
  elements,
  specs,
}: ModuleSubsectionBandProps) {
  const { theme, t } = useSitePreferences();
  const isDark = theme === 'dark';
  const [subTab, setSubTab] = useState<'thread' | 'elements' | 'specs'>('thread');
  const [selectedEl, setSelectedEl] = useState(0);

  const headingColor = isDark ? 'text-white' : 'text-slate-950';
  const mutedText = isDark ? 'text-zinc-400' : 'text-slate-600';

  return (
    <section
      className={`border-t py-16 sm:py-20 transition-colors ${
        isDark ? 'border-white/[0.08] bg-[#0F131F]' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#6366F1]">
              {t('thread.eyebrow')}
            </div>
            <h2 className={`mt-1 text-xl font-bold tracking-tight sm:text-2xl ${headingColor}`}>
              {t('sub.architectureTitle')}
            </h2>
          </div>

          <div
            className={`inline-flex rounded-xl border p-1 text-xs ${
              isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-100'
            }`}
          >
            {(
              [
                { id: 'thread', labelKey: 'sub.tabThread' as TranslationKey },
                { id: 'elements', labelKey: 'sub.tabElements' as TranslationKey },
                { id: 'specs', labelKey: 'sub.tabSpecs' as TranslationKey },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  subTab === tab.id
                    ? 'bg-[#5B5FEF] text-white shadow-sm'
                    : isDark
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div key={subTab} className="animate-panel-enter mt-8">
          {subTab === 'thread' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {threadSteps.map((st, idx) => (
                <div
                  key={st.step}
                  className={`relative rounded-2xl border p-5 ${
                    isDark
                      ? 'border-white/10 bg-[#131826]'
                      : 'border-slate-200 bg-slate-50 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#5B5FEF]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#6366F1]">
                      {st.step}
                    </span>
                    {idx < threadSteps.length - 1 && (
                      <ArrowRight className="hidden h-4 w-4 text-[#6366F1] md:block" />
                    )}
                  </div>
                  <h3 className={`mt-4 text-sm font-bold ${headingColor}`}>{st.title}</h3>
                  <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>{st.detail}</p>
                </div>
              ))}
            </div>
          )}

          {subTab === 'elements' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                {elements.map((el, idx) => (
                  <button
                    key={el.label}
                    type="button"
                    onClick={() => setSelectedEl(idx)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                      selectedEl === idx
                        ? 'border-[#5B5FEF] bg-[#5B5FEF]/12'
                        : isDark
                          ? 'border-white/10 bg-[#131826] hover:border-white/25'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <span className={`text-xs font-semibold ${headingColor}`}>{el.label}</span>
                    <span className="rounded-md bg-[#5B5FEF]/12 px-2 py-0.5 text-[11px] font-semibold text-[#6366F1]">
                      {el.token}
                    </span>
                  </button>
                ))}
              </div>
              <div
                className={`flex flex-col justify-center rounded-2xl border p-6 lg:col-span-7 ${
                  isDark ? 'border-white/10 bg-[#0B0D14]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-[#6366F1]">
                  {elements[selectedEl]?.token ?? elements[0]?.token}
                </div>
                <div className={`mt-2 text-base font-bold ${headingColor}`}>
                  {elements[selectedEl]?.label ?? elements[0]?.label}
                </div>
                <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
                  {elements[selectedEl]?.role ?? elements[0]?.role}
                </p>
              </div>
            </div>
          )}

          {subTab === 'specs' && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {specs.map((sp) => (
                <div
                  key={sp.label}
                  className={`rounded-xl border p-4 ${
                    isDark ? 'border-white/10 bg-[#131826]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className={`text-[11px] font-medium ${mutedText}`}>{sp.label}</div>
                  <div className={`mt-1.5 text-xs font-bold ${headingColor}`}>
                    {sp.value}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
