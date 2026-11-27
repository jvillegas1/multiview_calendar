'use client';

import { useState, useTransition } from 'react';
import { InlineInput } from './InlineInput';
import { BoxEditor } from './BoxEditor';
import { updateWindow, deleteWindow, toggleNoMultiview, createBox } from '@/lib/actions';
import type { Window } from '@/lib/types';
import clsx from 'clsx';

function getGameTimeLabel(startTime: string | null): 'early' | 'late' | null {
  if (!startTime) return null;
  const match = startTime.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return parseInt(match[1], 10) < 14 ? 'early' : 'late';
}

interface WindowEditorProps {
  window: Window;
}

export function WindowEditor({ window }: WindowEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);
  const [expanded, setExpanded] = useState(!window.noMultiview);
  const gameTimeLabel = getGameTimeLabel(window.startTime);
  const regionClass = window.region.toLowerCase();

  const handleSave = async (field: string, value: string | null) => {
    const result = await updateWindow(window.id, { [field]: value });
    return { success: result.success };
  };

  const handleToggle = () => startTransition(async () => { await toggleNoMultiview(window.id); });
  const handleDelete = () => { if (confirm('Delete window?')) { setIsDeleting(true); startTransition(async () => { await deleteWindow(window.id); }); } };
  const handleAddBox = () => startTransition(async () => { await createBox(window.id); });

  if (window.noMultiview) {
    return (
      <div className={clsx('window-card no-multiview', isDeleting && 'opacity-30')}>
        <div className="window-header">
          <div className="flex items-center gap-3">
            <span className="status-dot warning" />
            <span className={clsx('badge badge-region', regionClass)}>{window.region}</span>
            <span className="text-secondary">No Multiview</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleToggle} disabled={isPending} className="btn btn-sm">Enable</button>
            <button onClick={handleDelete} disabled={isPending || isDeleting} className="btn btn-icon btn-sm">✕</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx('window-card', isPending && 'opacity-70', isDeleting && 'opacity-30')}>
      <div className="window-header">
        <div className="window-meta">
          <span className="status-dot ready" />
          <span className={clsx('badge badge-region', regionClass)}>{window.region}</span>
          {gameTimeLabel && (
            <span className={clsx('badge', 'badge-time', gameTimeLabel)}>
              {gameTimeLabel === 'early' ? '☀ Early Games' : '🌙 Late Games'}
            </span>
          )}
          {window.multiviewOutput && <span className="window-output">{window.multiviewOutput}</span>}
          <div className="flex items-center gap-2 text-sm text-secondary">
            <InlineInput value={window.startTime} onSave={(v) => handleSave('startTime', v)} placeholder="Start" mono className="w-auto" />
            <span>→</span>
            <InlineInput value={window.endTime} onSave={(v) => handleSave('endTime', v)} placeholder="End" mono className="w-auto" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <InlineInput value={window.multiviewOutput} onSave={(v) => handleSave('multiviewOutput', v)} placeholder="mv-XX" mono className="w-auto" />
          <button onClick={() => setExpanded(!expanded)} className="btn btn-sm">{expanded ? '▼' : '▶'} {window.boxes.length}</button>
          <button onClick={handleToggle} disabled={isPending} className="btn btn-sm" title="No Multiview">⊘</button>
          <button onClick={handleDelete} disabled={isPending || isDeleting} className="btn btn-icon btn-sm btn-danger">✕</button>
        </div>
      </div>
      {expanded && (
        <div className="window-body">
          {window.boxes.length > 0 ? (
            <div className="box-grid">{window.boxes.map((box) => <BoxEditor key={box.id} box={box} region={window.region} />)}</div>
          ) : (
            <div className="empty-state py-4"><span className="text-muted">No boxes</span></div>
          )}
          <button onClick={handleAddBox} disabled={isPending} className="btn btn-sm mt-3 w-full">+ Add Box</button>
        </div>
      )}
    </div>
  );
}
