'use client';

import { useState, useTransition } from 'react';
import { createMatchdayWithCompetition, createMatchday, getCompetitions } from '@/lib/actions';
import { LEAGUE_PRESETS } from '@/lib/constants';

interface AddMatchdayButtonProps {
  large?: boolean;
}

export function AddMatchdayButton({ large }: AddMatchdayButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [showModal, setShowModal] = useState(false);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [competitionName, setCompetitionName] = useState('');
  const [phase, setPhase] = useState('');
  const [matchdayNumber, setMatchdayNumber] = useState('1');
  const [existingCompetitions, setExistingCompetitions] = useState<Array<{ id: string; name: string; phase: string | null }>>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState('');

  const selectedPreset = LEAGUE_PRESETS.find((l) => l.name === competitionName);
  const availablePhases = selectedPreset?.phases || [];

  const handleOpen = async () => {
    setShowModal(true);
    const comps = await getCompetitions();
    setExistingCompetitions(comps);
    if (comps.length > 0) {
      setMode('existing');
      setSelectedCompetitionId(comps[0].id);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setCompetitionName('');
    setPhase('');
    setMatchdayNumber('1');
    setSelectedCompetitionId('');
  };

  const handlePresetSelect = (presetName: string) => {
    setCompetitionName(presetName);
    const preset = LEAGUE_PRESETS.find((l) => l.name === presetName);
    setPhase(preset?.phases ? preset.phases[0] : '');
  };

  const handleCreate = () => {
    const num = parseInt(matchdayNumber, 10);
    if (isNaN(num) || num < 1) return;

    startTransition(async () => {
      if (mode === 'new') {
        if (!competitionName) return;
        await createMatchdayWithCompetition(competitionName, phase || null, num);
      } else {
        if (!selectedCompetitionId) return;
        await createMatchday(selectedCompetitionId, num);
      }
      handleClose();
    });
  };

  return (
    <>
      <button onClick={handleOpen} className={large ? 'btn btn-primary' : 'btn btn-primary btn-sm'}>
        + New Matchday
      </button>

      {showModal && (
        <div className="modal-overlay" onClick={handleClose}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Matchday</h2>
              <button onClick={handleClose} className="btn btn-icon btn-sm">✕</button>
            </div>

            <div className="modal-body">
              {existingCompetitions.length > 0 && (
                <div className="mode-tabs">
                  <button onClick={() => setMode('existing')} className={mode === 'existing' ? 'active' : ''}>
                    Add to Existing Competition
                  </button>
                  <button onClick={() => setMode('new')} className={mode === 'new' ? 'active' : ''}>
                    New Competition
                  </button>
                </div>
              )}

              {mode === 'existing' && existingCompetitions.length > 0 ? (
                <div className="form-group">
                  <label>Competition</label>
                  <select value={selectedCompetitionId} onChange={(e) => setSelectedCompetitionId(e.target.value)} className="w-full">
                    {existingCompetitions.map((comp) => (
                      <option key={comp.id} value={comp.id}>
                        {comp.name}{comp.phase ? ` - ${comp.phase}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label>League / Competition</label>
                    <select value={competitionName} onChange={(e) => handlePresetSelect(e.target.value)} className="w-full">
                      <option value="">-- Select League --</option>
                      {LEAGUE_PRESETS.map((league) => (
                        <option key={league.name} value={league.name}>{league.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Or enter custom name</label>
                    <input type="text" value={competitionName} onChange={(e) => setCompetitionName(e.target.value)} placeholder="e.g. Copa del Rey" className="w-full" />
                  </div>
                  <div className="form-group">
                    <label>Phase (optional)</label>
                    {availablePhases.length > 0 ? (
                      <select value={phase} onChange={(e) => setPhase(e.target.value)} className="w-full">
                        <option value="">-- Select Phase --</option>
                        {availablePhases.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    ) : (
                      <input type="text" value={phase} onChange={(e) => setPhase(e.target.value)} placeholder="e.g. Group Stage, Final" className="w-full" />
                    )}
                  </div>
                </>
              )}

              <div className="form-group">
                <label>Matchday Number</label>
                <input type="number" value={matchdayNumber} onChange={(e) => setMatchdayNumber(e.target.value)} min={1} className="w-full" />
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={handleClose} className="btn">Cancel</button>
              <button onClick={handleCreate} disabled={isPending || (mode === 'new' ? !competitionName : !selectedCompetitionId)} className="btn btn-primary">
                {isPending ? 'Creating...' : 'Create Matchday'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
