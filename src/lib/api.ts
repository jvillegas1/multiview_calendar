import type { ActionResult, Matchday } from './types';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '/api/index.php' : './api/index.php');

async function post<T>(action: string, body: Record<string, unknown> = {}): Promise<ActionResult<T>> {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  });
  const data = await res.json();
  if (!res.ok) return { success: false, error: data.error || 'Request failed' };
  return data;
}

export async function getMatchdays(): Promise<Matchday[]> {
  const url = API.includes('?') ? `${API}&resource=matchdays` : `${API}?resource=matchdays`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load matchdays');
  return res.json();
}

export async function getCompetitions() {
  const url = API.includes('?') ? `${API}&resource=competitions` : `${API}?resource=competitions`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load competitions');
  return res.json();
}

export function updateCompetition(competitionId: string, data: { name?: string; phase?: string | null }) {
  return post<{ id: string }>('updateCompetition', { id: competitionId, data });
}

export function createMatchday(competitionId: string, number: number) {
  return post<{ id: string }>('createMatchday', { competitionId, number });
}

export function createMatchdayWithCompetition(competitionName: string, phase: string | null, matchdayNumber: number) {
  return post<{ id: string; competitionId: string }>('createMatchdayWithCompetition', {
    name: competitionName,
    phase,
    number: matchdayNumber,
  });
}

export function updateMatchday(matchdayId: string, data: { number?: number }) {
  return post<{ id: string }>('updateMatchday', { id: matchdayId, data });
}

export function deleteMatchday(matchdayId: string) {
  return post('deleteMatchday', { id: matchdayId });
}

export function createDay(matchdayId: string, date: string, title?: string) {
  return post<{ id: string }>('createDay', { matchdayId, date, title });
}

export function updateDay(dayId: string, data: { title?: string | null; date?: string }) {
  return post<{ id: string }>('updateDay', { id: dayId, data });
}

export function deleteDay(dayId: string) {
  return post('deleteDay', { id: dayId });
}

export function updateWindow(
  windowId: string,
  data: { startTime?: string | null; endTime?: string | null; multiviewOutput?: string | null; noMultiview?: boolean }
) {
  return post<{ id: string }>('updateWindow', { id: windowId, data });
}

export function createWindow(dayId: string, region: string) {
  return post<{ id: string }>('createWindow', { dayId, region });
}

export function deleteWindow(windowId: string) {
  return post('deleteWindow', { id: windowId });
}

export function toggleNoMultiview(windowId: string) {
  return post<{ noMultiview: boolean }>('toggleNoMultiview', { id: windowId });
}

export function updateBox(
  boxId: string,
  data: { boxNumber?: number; source?: string | null; game?: string | null; inflowId?: string | null; mobiiId?: string | null }
) {
  return post<{ id: string; warnings: string[] }>('updateBox', { id: boxId, data });
}

export function createBox(windowId: string) {
  return post<{ id: string }>('createBox', { windowId });
}

export function deleteBox(boxId: string) {
  return post('deleteBox', { id: boxId });
}
