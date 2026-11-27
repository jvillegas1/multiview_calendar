'use client';

import { useEffect, useMemo, useState } from 'react';
import { MatchdayView } from './MatchdayView';
import { AddMatchdayButton } from './AddMatchdayButton';
import type { Matchday } from '@/lib/types';
import clsx from 'clsx';

interface ScheduleViewProps {
  matchdays: Matchday[];
}

function groupByCompetition(matchdays: Matchday[]) {
  const groups = new Map<string, { competition: Matchday['competition']; matchdays: Matchday[] }>();

  for (const matchday of matchdays) {
    const group = groups.get(matchday.competitionId);
    if (group) {
      group.matchdays.push(matchday);
    } else {
      groups.set(matchday.competitionId, { competition: matchday.competition, matchdays: [matchday] });
    }
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      matchdays: [...group.matchdays].sort((a, b) => a.number - b.number),
    }))
    .sort((a, b) => a.competition.name.localeCompare(b.competition.name));
}

function competitionLabel(competition: Matchday['competition']) {
  return competition.name;
}

export function ScheduleView({ matchdays }: ScheduleViewProps) {
  const tournaments = useMemo(() => groupByCompetition(matchdays), [matchdays]);
  const [selectedId, setSelectedId] = useState(tournaments[0]?.competition.id ?? '');

  useEffect(() => {
    if (!tournaments.some((t) => t.competition.id === selectedId)) {
      setSelectedId(tournaments[0]?.competition.id ?? '');
    }
  }, [tournaments, selectedId]);

  const selected = tournaments.find((t) => t.competition.id === selectedId);

  return (
    <div className="container">
      <div className="page-toolbar">
        <h1 className="page-title">Multiview Schedule</h1>
        <AddMatchdayButton />
      </div>

      {tournaments.length > 0 ? (
        <>
          <div className="tournament-bar">
            <div className="tournament-tabs">
              {tournaments.map(({ competition, matchdays: items }) => (
                <button
                  key={competition.id}
                  onClick={() => setSelectedId(competition.id)}
                  className={clsx('tournament-tab', selectedId === competition.id && 'active')}
                >
                  <span className="tournament-tab-name">{competitionLabel(competition)}</span>
                  <span className="tournament-tab-count">{items.length}</span>
                </button>
              ))}
            </div>
          </div>

          {selected && (
            <div className="tournament-panel">
              <div className="tournament-panel-header">
                <h2 className="tournament-panel-title">{selected.competition.name}</h2>
                <span className="tournament-panel-meta">
                  {selected.matchdays.length} matchday{selected.matchdays.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="tournament-matchdays">
                {selected.matchdays.map((matchday) => (
                  <MatchdayView key={matchday.id} matchday={matchday} hideCompetition />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state" style={{ minHeight: '50vh' }}>
          <h2 className="font-semibold mb-2">No Matchdays Found</h2>
          <p className="text-muted text-sm mb-4">Create your first matchday to get started</p>
          <AddMatchdayButton large />
        </div>
      )}
    </div>
  );
}
