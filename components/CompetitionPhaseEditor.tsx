'use client';

import { useEffect, useState, useTransition } from 'react';
import { updateCompetition } from '@/lib/actions';
import { LEAGUE_PRESETS } from '@/lib/constants';
import clsx from 'clsx';

interface CompetitionPhaseEditorProps {
  competitionId: string;
  competitionName: string;
  phase: string | null;
}

export function CompetitionPhaseEditor({ competitionId, competitionName, phase }: CompetitionPhaseEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [editPhase, setEditPhase] = useState(phase || '');

  useEffect(() => {
    setEditPhase(phase || '');
  }, [phase]);

  const availablePhases = LEAGUE_PRESETS.find((l) => l.name === competitionName)?.phases || [];

  const handleSave = () => {
    startTransition(async () => {
      await updateCompetition(competitionId, { phase: editPhase || null });
      setIsEditing(false);
    });
  };

  const handleCancel = () => {
    setEditPhase(phase || '');
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="matchday-phase-editor">
        {availablePhases.length > 0 ? (
          <select value={editPhase} onChange={(e) => setEditPhase(e.target.value)} className="phase-select">
            <option value="">-- Phase --</option>
            {availablePhases.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={editPhase}
            onChange={(e) => setEditPhase(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel(); }}
            placeholder="Phase (optional)"
            autoFocus
            className="phase-input"
          />
        )}
        <button onClick={handleSave} disabled={isPending} className="btn btn-sm btn-primary">Save</button>
        <button onClick={handleCancel} className="btn btn-sm">Cancel</button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={clsx('matchday-phase', !phase && 'matchday-phase-empty')}
      onClick={() => setIsEditing(true)}
      title="Click to edit phase"
    >
      {phase || 'Add phase...'}
    </button>
  );
}
