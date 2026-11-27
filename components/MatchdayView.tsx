'use client';

import { useState, useTransition } from 'react';
import { DayView } from './DayView';
import { CompetitionPhaseEditor } from './CompetitionPhaseEditor';
import { createDay, updateCompetition, updateMatchday, deleteMatchday } from '@/lib/actions';
import { LEAGUE_PRESETS } from '@/lib/constants';
import type { Matchday } from '@/lib/types';
import clsx from 'clsx';

interface MatchdayViewProps {
  matchday: Matchday;
  hideCompetition?: boolean;
}

export function MatchdayView({ matchday, hideCompetition = false }: MatchdayViewProps) {
  const [isPending, startTransition] = useTransition();
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAddDay, setShowAddDay] = useState(false);
  const [newDayDate, setNewDayDate] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditingCompetition, setIsEditingCompetition] = useState(false);
  const [editName, setEditName] = useState(matchday.competition.name);
  const [isEditingNumber, setIsEditingNumber] = useState(false);
  const [editNumber, setEditNumber] = useState(matchday.number.toString());

  const totalWindows = matchday.days.reduce((sum, d) => sum + d.windows.length, 0);
  const totalBoxes = matchday.days.reduce((sum, d) => sum + d.windows.reduce((s, w) => s + w.boxes.length, 0), 0);

  const handleAddDay = () => {
    if (!newDayDate) return;
    startTransition(async () => {
      await createDay(matchday.id, newDayDate, newDayTitle || undefined);
      setNewDayDate('');
      setNewDayTitle('');
      setShowAddDay(false);
    });
  };

  const handleSaveCompetition = () => {
    startTransition(async () => {
      await updateCompetition(matchday.competition.id, { name: editName });
      setIsEditingCompetition(false);
    });
  };

  const handleSaveNumber = () => {
    const num = parseInt(editNumber, 10);
    if (isNaN(num) || num < 1) return;
    startTransition(async () => {
      await updateMatchday(matchday.id, { number: num });
      setIsEditingNumber(false);
    });
  };

  const handleDelete = () => {
    if (confirm(`Delete Matchday ${matchday.number} (${matchday.competition.name})? This will delete all days, windows, and boxes.`)) {
      setIsDeleting(true);
      startTransition(async () => { await deleteMatchday(matchday.id); });
    }
  };

  const handlePresetSelect = (presetName: string) => {
    setEditName(presetName);
  };

  const cancelNumberEdit = () => {
    setEditNumber(matchday.number.toString());
    setIsEditingNumber(false);
  };

  const cancelCompetitionEdit = () => {
    setEditName(matchday.competition.name);
    setIsEditingCompetition(false);
  };

  return (
    <div className={clsx('matchday-container mb-8', isDeleting && 'opacity-30')}>
      <div className="matchday-header">
        <button onClick={() => setIsExpanded(!isExpanded)} className="expand-btn" title={isExpanded ? 'Collapse' : 'Expand'}>
          {isExpanded ? '▼' : '▶'}
        </button>

        {isEditingNumber ? (
          <div className="flex items-center gap-2">
            <span className="text-muted">MD</span>
            <input
              type="number"
              value={editNumber}
              onChange={(e) => setEditNumber(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSaveNumber(); if (e.key === 'Escape') cancelNumberEdit(); }}
              min={1}
              autoFocus
              style={{ width: '60px', fontSize: '24px', fontWeight: 700, textAlign: 'center' }}
              className="matchday-number-input"
            />
            <button onClick={handleSaveNumber} disabled={isPending} className="btn btn-sm btn-primary">✓</button>
            <button onClick={cancelNumberEdit} className="btn btn-sm">✕</button>
          </div>
        ) : (
          <div className="matchday-number" onClick={() => setIsEditingNumber(true)} title="Click to edit">
            MD{matchday.number}
          </div>
        )}

        <CompetitionPhaseEditor
          competitionId={matchday.competition.id}
          competitionName={matchday.competition.name}
          phase={matchday.competition.phase}
        />

        {!hideCompetition && (
          isEditingCompetition ? (
            <div className="competition-editor">
              <div className="flex items-center gap-2 flex-wrap">
                <select value={editName} onChange={(e) => handlePresetSelect(e.target.value)} className="competition-select">
                  <option value="">-- Select League --</option>
                  {LEAGUE_PRESETS.map((league) => (
                    <option key={league.name} value={league.name}>{league.name}</option>
                  ))}
                </select>
                <span className="text-muted">or</span>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Custom league name" style={{ width: '180px' }} />
                <button onClick={handleSaveCompetition} disabled={isPending || !editName} className="btn btn-sm btn-primary">Save</button>
                <button onClick={cancelCompetitionEdit} className="btn btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="matchday-info" onClick={() => setIsEditingCompetition(true)} title="Click to edit">
              <div className="matchday-competition">{matchday.competition.name}</div>
            </div>
          )
        )}

        <div className="flex items-center gap-4 text-sm ml-auto">
          <div><span className="text-muted">Days:</span> <span className="mono font-semibold">{matchday.days.length}</span></div>
          <div><span className="text-muted">Windows:</span> <span className="mono font-semibold">{totalWindows}</span></div>
          <div><span className="text-muted">Boxes:</span> <span className="mono font-semibold">{totalBoxes}</span></div>
        </div>

        <button onClick={() => setShowAddDay(!showAddDay)} className="btn btn-primary btn-sm">+ Add Day</button>
        <button onClick={handleDelete} disabled={isPending || isDeleting} className="btn btn-icon btn-sm btn-danger" title="Delete Matchday">✕</button>
      </div>

      {isExpanded && (
        <div className="matchday-content">
          {showAddDay && (
            <div className="add-day-form">
              <label className="text-sm text-secondary">Title:</label>
              <input type="text" value={newDayTitle} onChange={(e) => setNewDayTitle(e.target.value)} placeholder="e.g. DAY 1, Early Games" style={{ width: '180px' }} />
              <label className="text-sm text-secondary">Date:</label>
              <input type="date" value={newDayDate} onChange={(e) => setNewDayDate(e.target.value)} />
              <button onClick={handleAddDay} disabled={isPending || !newDayDate} className="btn btn-primary btn-sm">Create Day</button>
              <button onClick={() => { setShowAddDay(false); setNewDayDate(''); setNewDayTitle(''); }} className="btn btn-sm">Cancel</button>
            </div>
          )}

          {matchday.days.length > 0 ? (
            matchday.days.map((day) => <DayView key={day.id} day={day} />)
          ) : (
            <div className="empty-state py-8">
              <span className="text-muted">No days configured. Click "Add Day" to create one.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
