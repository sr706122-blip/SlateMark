import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import type { BackgroundMode } from '../types/board';
import { getHostnameLabel } from '../utils/url';

interface BackgroundContentProps {
  mode: BackgroundMode;
  photoUrl: string | null;
  webpageUrl: string | null;
}

const SAMPLE_TABS = ['Overview', 'Checklist', 'Notes'] as const;
type SampleTab = (typeof SAMPLE_TABS)[number];

const INITIAL_TASKS = [
  { id: 't1', label: 'Review mobile layout spacing', done: true },
  { id: 't2', label: 'Highlight key measurements in yellow', done: false },
  { id: 't3', label: 'Switch to Interact mode to scroll and tap', done: false },
  { id: 't4', label: 'Export annotated snapshot as PNG', done: false },
];

export function BackgroundContent({ mode, photoUrl, webpageUrl }: BackgroundContentProps) {
  const [sampleTab, setSampleTab] = useState<SampleTab>('Overview');
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [counter, setCounter] = useState(0);

  if (mode === 'none') return null;

  if (mode === 'photo' && photoUrl) {
    return (
      <div className="fixed inset-0 z-0 overflow-auto touch-pan-x touch-pan-y">
        <img
          src={photoUrl}
          alt="Background photo for annotation"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain select-none"
        />
      </div>
    );
  }

  if (mode === 'webpage' && webpageUrl) {
    return (
      <div className="fixed inset-0 z-0 flex flex-col bg-white">
        <iframe
          title={`Background webpage ${getHostnameLabel(webpageUrl)}`}
          src={webpageUrl}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerPolicy="no-referrer"
          className="h-full w-full border-0"
        />
        <a
          href={webpageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed top-[62px] left-3 z-10 flex items-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>{getHostnameLabel(webpageUrl)}</span>
        </a>
      </div>
    );
  }

  // Interactive sample document for immediately testing pass-through scrolling, tabs, checkboxes, and buttons
  return (
    <div
      data-testid="sample-background-content"
      className="fixed inset-0 z-0 overflow-y-auto bg-[#f6f8fa] text-slate-900 touch-pan-y"
    >
      <div className="mx-auto max-w-2xl px-5 pb-32 pt-20 sm:px-8 sm:pt-24">
        <p className="text-xs font-medium text-slate-500">
          Interactive Sample Page · Use Interact mode to tap &amp; scroll
        </p>
        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Field Study: Mobile Annotation Flow
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
          Tap the <strong className="font-semibold text-slate-900">Interact</strong> button on the
          floating menu to click tabs, toggle tasks, and scroll freely underneath your ink. Switch
          back to <strong className="font-semibold text-slate-900">Pen</strong> or{' '}
          <strong className="font-semibold text-slate-900">Marker</strong> anytime to annotate
          right on top.
        </p>

        {/* Segmented tabs */}
        <div
          role="tablist"
          aria-label="Sample content sections"
          className="mt-6 flex items-center gap-1 rounded-xl bg-slate-200/80 p-1"
        >
          {SAMPLE_TABS.map((tab) => {
            const active = sampleTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSampleTab(tab)}
                className={`min-h-[38px] flex-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Interactive Tab Body */}
        {sampleTab === 'Overview' && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Completed</div>
                <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
                  {tasks.filter((t) => t.done).length}/{tasks.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Tap Counter</div>
                <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
                  {counter}
                </div>
              </div>
              <div className="col-span-2 flex items-center rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1">
                <button
                  type="button"
                  onClick={() => setCounter((c) => c + 1)}
                  className="min-h-[42px] w-full rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-transform active:scale-95"
                >
                  Tap to Count
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {[
                {
                  q: 'How does pass-through work?',
                  a: 'When Interact mode is active, the drawing layer lets every tap, scroll, and button press go directly to the content underneath while your floating menu stays fully clickable.',
                },
                {
                  q: 'Can I move the floating menu out of the way?',
                  a: 'Yes. Drag the grip handle on the left edge of the tool dock anywhere on screen, or tap the minimize button to collapse it into a draggable Tools bubble.',
                },
                {
                  q: 'What about other apps on my phone?',
                  a: 'Web browsers restrict pages from drawing over other native OS apps for security. Inside SlateMark, you can annotate any photo, screenshot, or embeddable webpage with full click-through.',
                },
              ].map((item, idx) => {
                const isOpen = expandedFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setExpandedFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {sampleTab === 'Checklist' && (
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() =>
                  setTasks((prev) =>
                    prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                  )
                }
                aria-pressed={task.done}
                className="flex min-h-[54px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    task.done
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span
                  className={`text-sm font-medium ${
                    task.done ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                >
                  {task.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {sampleTab === 'Notes' && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <label htmlFor="sample-notes-area" className="block text-xs font-semibold text-slate-600">
              Editable Scratchpad (works right under your drawings)
            </label>
            <textarea
              id="sample-notes-area"
              rows={6}
              defaultValue="Try selecting this text or typing more lines while your floating annotation menu stays right above it."
              className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {/* Extra scrollable prose to verify touch scrolling passes through cleanly */}
        <section className="mt-8 space-y-3 border-t border-slate-200 pt-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Quick Workflow Tips
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Start with <strong className="text-slate-800">Add → Live Webpage</strong> to place any
            embeddable reference page behind your canvas, or upload a screenshot to review mobile
            designs. Whenever you need to scroll further down or click a control, switch to{' '}
            <strong className="text-slate-800">Interact</strong> and keep the floating menu handy
            to jump right back into drawing.
          </p>
        </section>
      </div>
    </div>
  );
}
