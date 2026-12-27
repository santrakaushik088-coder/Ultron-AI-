import React from 'react';
import {
  Activity,
  Bot,
  Brain,
  Cpu,
  KeyRound,
  MessageSquare,
  Mic,
  Settings,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { ScreenId } from '../types/ultron';

export interface NavItem {
  id: ScreenId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  group: 'Core' | 'Intelligence' | 'System';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'ULTRON Home', shortLabel: 'Home', icon: Bot, group: 'Core' },
  { id: 'chat', label: 'AI Chat', shortLabel: 'Chat', icon: MessageSquare, group: 'Core' },
  { id: 'voice', label: 'Voice Assistant', shortLabel: 'Voice', icon: Mic, group: 'Core' },
  { id: 'studio', label: 'Voice Studio', shortLabel: 'Studio', icon: Activity, group: 'Core' },
  { id: 'memory', label: 'AI Memory', shortLabel: 'Memory', icon: Brain, group: 'Intelligence' },
  { id: 'phone', label: 'Phone Control', shortLabel: 'Phone', icon: Smartphone, group: 'Intelligence' },
  { id: 'tools', label: 'AI Tools', shortLabel: 'Tools', icon: Wrench, group: 'Intelligence' },
  { id: 'api', label: 'API & Backend', shortLabel: 'API', icon: KeyRound, group: 'System' },
  { id: 'permissions', label: 'Permissions', shortLabel: 'Access', icon: ShieldCheck, group: 'System' },
  { id: 'settings', label: 'Settings & APK', shortLabel: 'Settings', icon: Settings, group: 'System' },
];

interface SidebarNavProps {
  activeScreen: ScreenId;
  onSelect: (screen: ScreenId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  ownerName: string;
  addressAs: string;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeScreen,
  onSelect,
  mobileOpen,
  onCloseMobile,
  ownerName,
  addressAs,
}) => {
  const groups: Array<'Core' | 'Intelligence' | 'System'> = ['Core', 'Intelligence', 'System'];

  const renderNavBody = (isDrawer: boolean) => (
    <div className="flex flex-col h-full bg-[#0C0E13] border-r border-[#D4DCEA]/10">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#D4DCEA]/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('home');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] rounded"
        >
          <Cpu className="w-5 h-5 text-[#E11D2E] shrink-0" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#EDF0F6]">
            ULTRON AI
          </span>
        </button>
        {isDrawer && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#98A1B1] hover:text-[#EDF0F6] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-3 mb-2 text-[12px] font-medium text-[#707889]">
              {group}
            </div>
            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full min-h-[42px] px-3 flex items-center gap-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] ${
                      active
                        ? 'bg-[#1A1D26] text-[#EDF0F6] border border-[#E11D2E]/45'
                        : 'text-[#98A1B1] hover:text-[#EDF0F6] hover:bg-[#14171F] border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#E11D2E]' : 'text-[#707889]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#D4DCEA]/10 text-xs text-[#98A1B1] shrink-0">
        <div className="font-medium text-[#EDF0F6] truncate">{ownerName} · {addressAs}</div>
        <div className="mt-0.5 text-[#707889] truncate">Motorola Edge 60 Fusion</div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 h-full">{renderNavBody(false)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {renderNavBody(true)}
          </div>
        </div>
      )}
    </>
  );
};
