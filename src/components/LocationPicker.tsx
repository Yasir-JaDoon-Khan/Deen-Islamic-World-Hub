import React, { useMemo, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { CityLocation } from '../types';
import {
  ALL_LOCATIONS,
  getCountryFlag,
  TOTAL_UNIQUE_COUNTRIES,
  type LocationRegion,
} from '../data/locationsData';

const REGION_TABS: Array<'All' | LocationRegion> = [
  'All',
  'Pakistan',
  'Middle East',
  'Asia',
  'Africa',
  'Europe & Global',
];

const PAGE_SIZE = 120;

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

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

  const shown = matches.slice(0, visibleCount);
  const remaining = matches.length - shown.length;

  const handlePick = (loc: CityLocation) => {
    onSelect(loc);
    setOpen(false);
    setQuery('');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C] dark:hover:border-[#E6BD58] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
            <span className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2] truncate">
              {getCountryFlag(selected.country)} {selected.name}, {selected.country}
            </span>
          </div>
          <span className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] whitespace-nowrap shrink-0">
            {open ? 'Close' : 'Search / Change'}
          </span>
        </button>
      </div>

      {open && (
        <div className="rounded-2xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 bg-[#F8F2E4] dark:bg-[#041710] p-3.5 space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={`Search all ${TOTAL_UNIQUE_COUNTRIES} countries, cities, or provinces…`}
              autoFocus
              className="w-full min-h-[40px] pl-9 pr-9 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526258] hover:text-[#0F2B21] dark:text-[#A6B9AF] dark:hover:text-[#F7F1E2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Region Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {REGION_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setRegion(tab);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`min-h-[32px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  region === tab
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/18 dark:border-[#E6BD58]/16'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Results Count */}
          <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] px-1">
            Showing {shown.length} of {matches.length} locations ({TOTAL_UNIQUE_COUNTRIES} countries &amp; territories worldwide)
          </p>

          {/* Scrollable List */}
          <div className="max-h-64 overflow-y-auto rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18">
            {matches.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#526258] dark:text-[#A6B9AF]">
                No cities found for “{query}”. Try searching another city or country, or tap Use GPS.
              </div>
            ) : (
              <>
                {shown.map((loc) => {
                  const active = loc.id === selected.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handlePick(loc)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15'
                          : 'hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base shrink-0" aria-hidden="true">
                          {getCountryFlag(loc.country)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                            {loc.name}
                          </p>
                          <p className="text-xs text-[#526258] dark:text-[#A6B9AF] truncate">
                            {loc.province ? `${loc.province}, ` : ''}
                            {loc.country}
                          </p>
                        </div>
                      </div>
                      {active ? (
                        <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
                      ) : (
                        <span className="font-mono-num text-[11px] text-[#526258] dark:text-[#A6B9AF] shrink-0">
                          UTC{loc.tzOffset >= 0 ? `+${loc.tzOffset}` : loc.tzOffset}
                        </span>
                      )}
                    </button>
                  );
                })}
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="w-full py-2.5 text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9]/60 dark:hover:bg-[#E6BD58]/10 cursor-pointer"
                  >
                    Load more locations ({remaining} remaining)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
