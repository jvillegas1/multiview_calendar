'use client';

import { useState, useTransition } from 'react';
import { WindowEditor } from './WindowEditor';
import { createWindow, deleteDay, updateDay } from '@/lib/actions';
import { DEFAULT_REGIONS, EXTRA_REGIONS } from '@/lib/constants';
import type { Day } from '@/lib/types';
import clsx from 'clsx';

interface DayViewProps {
  day: Day;
}

export function DayView({ day }: DayViewProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [showAddRegion, setShowAddRegion] = useState(false);
  const [enabledRegions, setEnabledRegions] = useState<string[]>([...DEFAULT_REGIONS]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(day.title || '');

  const windowsByRegion = day.windows.reduce((acc, w) => {
    if (!acc[w.region]) acc[w.region] = [];
    acc[w.region].push(w);
    return acc;
  }, {} as Record<string, typeof day.windows>);

  const regionsWithWindows = Object.keys(windowsByRegion);
  const visibleRegions = [...new Set([...enabledRegions, ...regionsWithWindows])];
  const displayRegions = selectedRegion ? [selectedRegion] : visibleRegions.filter((r) => windowsByRegion[r]?.length > 0);
  const availableToAdd = EXTRA_REGIONS.filter((r) => !enabledRegions.includes(r));

  const handleAddRegion = (region: string) => { setEnabledRegions((prev) => [...prev, region]); setShowAddRegion(false); };
  const handleAddWindow = (region: string) => startTransition(async () => { await createWindow(day.id, region); });
  const handleDeleteDay = () => {
    if (confirm(`Delete Day ${day.dayNumber} and all its windows?`)) {
      setIsDeleting(true);
      startTransition(async () => { await deleteDay(day.id); });
    }
  };
  const handleSaveTitle = () => {
    startTransition(async () => {
      await updateDay(day.id, { title: titleValue || null });
      setIsEditingTitle(false);
    });
  };

  const formatDate = (date: Date) => new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  const displayTitle = day.title || `DAY ${day.dayNumber}`;

  return (
    <div className={clsx('day-section', isDeleting && 'opacity-30', !isExpanded && 'day-section-collapsed')}>
      <div className="day-header">
        <button onClick={() => setIsExpanded(!isExpanded)} className="expand-btn" title={isExpanded ? 'Collapse' : 'Expand'}>
          {isExpanded ? '▼' : '▶'}
        </button>

        {isEditingTitle ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') { setTitleValue(day.title || ''); setIsEditingTitle(false); } }}
              placeholder={`DAY ${day.dayNumber}`}
              autoFocus
              style={{ width: '150px', padding: '4px 8px', fontSize: '14px', fontWeight: 600 }}
            />
            <button onClick={handleSaveTitle} disabled={isPending} className="btn btn-sm btn-primary">Save</button>
            <button onClick={() => { setTitleValue(day.title || ''); setIsEditingTitle(false); }} className="btn btn-sm">✕</button>
          </div>
        ) : (
          <span className="font-semibold editable" onClick={() => setIsEditingTitle(true)} title="Click to edit">{displayTitle}</span>
        )}
        <span className="day-date">{formatDate(day.date)}</span>
        <div className="flex gap-1 ml-auto">
          {regionsWithWindows.map((region) => (
            <span key={region} className={clsx('badge badge-region', region.toLowerCase())} style={{ fontSize: '10px' }}>{windowsByRegion[region].length}</span>
          ))}
        </div>
        <button onClick={handleDeleteDay} disabled={isPending || isDeleting} className="btn btn-icon btn-sm btn-danger" title="Delete Day">✕</button>
      </div>

      {isExpanded && (
        <div className="day-content">
          <div className="region-tabs">
            <button onClick={() => setSelectedRegion(null)} className={clsx('region-tab', !selectedRegion && 'active')}>All</button>
            {visibleRegions.map((region) => (
              <button key={region} onClick={() => setSelectedRegion(region)} className={clsx('region-tab', selectedRegion === region && 'active', !windowsByRegion[region]?.length && 'text-muted')}>
                {region}{windowsByRegion[region]?.length ? <span className="ml-1 opacity-50">({windowsByRegion[region].length})</span> : null}
              </button>
            ))}
            {availableToAdd.length > 0 && (
              <div className="relative">
                <button onClick={() => setShowAddRegion(!showAddRegion)} className="region-tab region-tab-add">+</button>
                {showAddRegion && (
                  <div className="region-dropdown">
                    {availableToAdd.map((region) => (
                      <button key={region} onClick={() => handleAddRegion(region)} className="region-dropdown-item">{region}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedRegion ? (
            <div className="mb-4">
              {windowsByRegion[selectedRegion]?.map((w) => <WindowEditor key={w.id} window={w} />)}
              {!windowsByRegion[selectedRegion]?.length && <div className="empty-state py-8"><span className="text-muted">No windows for {selectedRegion}</span></div>}
              <button onClick={() => handleAddWindow(selectedRegion)} disabled={isPending} className="btn btn-sm w-full btn-dashed">+ Add Window</button>
            </div>
          ) : displayRegions.length > 0 ? (
            displayRegions.map((region) => (
              <div key={region} className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={clsx('badge badge-region', region.toLowerCase())}>{region}</span>
                  <div className="region-divider" />
                </div>
                {windowsByRegion[region]?.map((w) => <WindowEditor key={w.id} window={w} />)}
                <button onClick={() => handleAddWindow(region)} disabled={isPending} className="btn btn-sm w-full mb-3 btn-dashed">+ Add Window for {region}</button>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <span className="text-muted mb-3">No windows configured</span>
              <div className="flex gap-2">{visibleRegions.map((r) => <button key={r} onClick={() => handleAddWindow(r)} disabled={isPending} className="btn btn-sm">+ {r}</button>)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
