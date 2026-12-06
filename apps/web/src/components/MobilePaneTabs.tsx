export type StudioPane = 'canvas' | 'list' | 'properties';

interface MobilePaneTabsProps {
  activePane: StudioPane;
  onChange: (pane: StudioPane) => void;
  listLabel: string;
  propertiesLabel?: string;
}

export function MobilePaneTabs({
  activePane,
  onChange,
  listLabel,
  propertiesLabel = 'Properties',
}: MobilePaneTabsProps) {
  const tabs: Array<{ id: StudioPane; label: string }> = [
    { id: 'canvas', label: 'Canvas' },
    { id: 'list', label: listLabel },
    { id: 'properties', label: propertiesLabel },
  ];

  return (
    <div className="mb-4 grid grid-cols-3 gap-1 rounded-md border border-[#27272A] bg-[#111113] p-1 lg:hidden">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded py-1.5 text-xs font-medium transition ${
            activePane === tab.id
              ? 'bg-zinc-800 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
