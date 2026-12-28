import React, { useMemo, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { CityLocation } from '../types';
import { ALL_LOCATIONS, type LocationRegion } from '../data/locationsData';

const REGION_TABS: Array<'All' | LocationRegion> = [
  'All',
  'Pakistan',
  'Middle East',
  'Asia',
  'Africa',
  'Europe & Global',
];

interface LocationPickerProps {
  selected: CityLocation;
  onSelect: (location: CityLocation) => void;
  defaultOpen?: boolean;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  selected,
  onSelect,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | LocationRegion>('All');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_LOCATIONS.filter((item) => {
      if (region !== 'All' && item.region !== region) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        (item.province?.toLowerCase().includes(q) ?? false) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [query, region]);

  const handlePick = (loc: CityLocation) => {
    onSelect(loc);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 hover:border-[#0F5149] dark:hover:border-[#5FA89A] flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
            <span className="text-sm font-medium text-[#17211E] dark:text-[#ECF0EE] truncate">
              {selected.name}, {selected.country}
            </span>
          </div>
          <span className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] whitespace-nowrap shrink-0">
            {open ? 'Close' : 'Search / Change'}
          </span>
        </button>
      </div>

      {open && (
        <div className="rounded-2xl border border-black/10 dark:border-white/15 bg-[#F6F7F5] dark:bg-[#0D1412] p-3.5 space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, province, or Muslim country…"
              autoFocus
              className="w-full min-h-[40px] pl-9 pr-9 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#56635F] hover:text-[#17211E] dark:text-[#98A6A1] dark:hover:text-[#ECF0EE]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Region Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {REGION_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRegion(tab)}
                className={`min-h-[32px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  region === tab
                    ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                    : 'bg-white dark:bg-[#141E1B] text-[#56635F] dark:text-[#98A6A1] border border-black/[0.06] dark:border-white/[0.08]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Results Count */}
          <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1] px-1">
            Showing {matches.length} {matches.length === 1 ? 'location' : 'locations'}
          </p>

          {/* Scrollable List */}
          <div className="max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {matches.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#56635F] dark:text-[#98A6A1]">
                No cities found for “{query}”. Try searching another city or country, or tap Use GPS.
              </div>
            ) : (
              matches.map((loc) => {
                const active = loc.id === selected.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handlePick(loc)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15'
                        : 'hover:bg-[#F6F7F5] dark:hover:bg-[#1B2724]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17211E] dark:text-[#ECF0EE] truncate">
                        {loc.name}
                      </p>
                      <p className="text-xs text-[#56635F] dark:text-[#98A6A1] truncate">
                        {loc.province ? `${loc.province}, ` : ''}
                        {loc.country}
                      </p>
                    </div>
                    {active ? (
                      <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
                    ) : (
                      <span className="font-mono-num text-[11px] text-[#56635F] dark:text-[#98A6A1] shrink-0">
                        UTC{loc.tzOffset >= 0 ? `+${loc.tzOffset}` : loc.tzOffset}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
