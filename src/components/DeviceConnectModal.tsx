import React from 'react';
import { Cast, Check, Laptop, Speaker, Smartphone, Tv, X } from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';

const SIMULATED_DEVICES = [
  { id: 'dev-browser', name: 'This Browser (Web Audio)', kind: 'laptop' },
  { id: 'dev-living', name: 'Living Room Soundbar', kind: 'speaker' },
  { id: 'dev-studio', name: 'Studio Display TV', kind: 'tv' },
  { id: 'dev-phone', name: 'Mobile Companion', kind: 'phone' },
];

export const DeviceConnectModal: React.FC = () => {
  const {
    isDeviceConnectOpen,
    setDeviceConnectOpen,
    connectedDeviceName,
    setConnectedDeviceName,
    showToast,
  } = useMetrolist();

  if (!isDeviceConnectOpen) return null;

  const iconFor = (kind: string) => {
    if (kind === 'speaker') return <Speaker className="w-5 h-5" />;
    if (kind === 'tv') return <Tv className="w-5 h-5" />;
    if (kind === 'phone') return <Smartphone className="w-5 h-5" />;
    return <Laptop className="w-5 h-5" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setDeviceConnectOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cast className="w-5 h-5 text-[var(--m3-primary)]" />
            <h3 className="font-display font-bold text-lg">Device Connect</h3>
          </div>
          <button
            type="button"
            onClick={() => setDeviceConnectOpen(false)}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--m3-on-surface-variant)]">
          Select an output endpoint or pair with another Metrolist session. Native mDNS/Cast hardware discovery requires a desktop or Android companion.
        </p>

        <div className="space-y-2">
          {SIMULATED_DEVICES.map((dev) => {
            const active = (connectedDeviceName ?? 'This Browser (Web Audio)') === dev.name;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() => {
                  setConnectedDeviceName(dev.id === 'dev-browser' ? null : dev.name);
                  showToast(`Audio output set to ${dev.name}`);
                  setDeviceConnectOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl transition-colors text-left ${
                  active
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {iconFor(dev.kind)}
                  <span className="text-sm font-medium">{dev.name}</span>
                </div>
                {active && <Check className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
