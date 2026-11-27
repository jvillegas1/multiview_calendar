'use server';

import { prisma } from './prisma';
import { revalidatePath } from 'next/cache';
import { matchdayInclude } from './types';

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

async function runAction<T>(fn: () => Promise<T>, error: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    revalidatePath('/');
    return { success: true, data };
  } catch (err) {
    console.error(error, err);
    return { success: false, error };
  }
}

export async function getCompetitions() {
  return prisma.competition.findMany({ orderBy: { name: 'asc' } });
}

export async function updateCompetition(
  competitionId: string,
  data: { name?: string; phase?: string | null }
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () => prisma.competition.update({ where: { id: competitionId }, data }).then((c) => ({ id: c.id })),
    'Failed to update competition'
  );
}

export async function createMatchday(
  competitionId: string,
  number: number
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () => prisma.matchday.create({ data: { competitionId, number } }).then((m) => ({ id: m.id })),
    'Failed to create matchday'
  );
}

export async function createMatchdayWithCompetition(
  competitionName: string,
  phase: string | null,
  matchdayNumber: number
): Promise<ActionResult<{ id: string; competitionId: string }>> {
  return runAction(async () => {
    const competition = await prisma.competition.create({ data: { name: competitionName, phase } });
    const matchday = await prisma.matchday.create({
      data: { competitionId: competition.id, number: matchdayNumber },
    });
    return { id: matchday.id, competitionId: competition.id };
  }, 'Failed to create matchday');
}

export async function updateMatchday(
  matchdayId: string,
  data: { number?: number }
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () => prisma.matchday.update({ where: { id: matchdayId }, data }).then((m) => ({ id: m.id })),
    'Failed to update matchday'
  );
}

export async function deleteMatchday(matchdayId: string): Promise<ActionResult> {
  return runAction(async () => {
    const matchday = await prisma.matchday.findUnique({
      where: { id: matchdayId },
      include: { competition: { include: { matchdays: true } } },
    });
    await prisma.matchday.delete({ where: { id: matchdayId } });
    if (matchday && matchday.competition.matchdays.length === 1) {
      await prisma.competition.delete({ where: { id: matchday.competitionId } });
    }
  }, 'Failed to delete matchday');
}

export async function createDay(
  matchdayId: string,
  date: string,
  title?: string
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const maxDay = await prisma.day.findFirst({
      where: { matchdayId },
      orderBy: { dayNumber: 'desc' },
    });
    const day = await prisma.day.create({
      data: {
        matchdayId,
        dayNumber: (maxDay?.dayNumber || 0) + 1,
        title: title || null,
        date: new Date(date),
      },
    });
    return { id: day.id };
  }, 'Failed to create day');
}

export async function updateDay(
  dayId: string,
  data: { title?: string | null; date?: string }
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () =>
      prisma.day
        .update({
          where: { id: dayId },
          data: { title: data.title, date: data.date ? new Date(data.date) : undefined },
        })
        .then((d) => ({ id: d.id })),
    'Failed to update day'
  );
}

export async function deleteDay(dayId: string): Promise<ActionResult> {
  return runAction(() => prisma.day.delete({ where: { id: dayId } }), 'Failed to delete day');
}

export async function updateWindow(
  windowId: string,
  data: {
    startTime?: string | null;
    endTime?: string | null;
    multiviewOutput?: string | null;
    noMultiview?: boolean;
  }
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () => prisma.multiviewWindow.update({ where: { id: windowId }, data }).then((w) => ({ id: w.id })),
    'Failed to update window'
  );
}

export async function createWindow(dayId: string, region: string): Promise<ActionResult<{ id: string }>> {
  return runAction(
    () =>
      prisma.multiviewWindow
        .create({ data: { dayId, region, noMultiview: false } })
        .then((w) => ({ id: w.id })),
    'Failed to create window'
  );
}

export async function deleteWindow(windowId: string): Promise<ActionResult> {
  return runAction(() => prisma.multiviewWindow.delete({ where: { id: windowId } }), 'Failed to delete window');
}

export async function toggleNoMultiview(windowId: string): Promise<ActionResult<{ noMultiview: boolean }>> {
  return runAction(async () => {
    const current = await prisma.multiviewWindow.findUnique({ where: { id: windowId } });
    if (!current) throw new Error('Window not found');
    const window = await prisma.multiviewWindow.update({
      where: { id: windowId },
      data: { noMultiview: !current.noMultiview },
    });
    return { noMultiview: window.noMultiview };
  }, 'Failed to toggle noMultiview');
}

export async function updateBox(
  boxId: string,
  data: {
    boxNumber?: number;
    source?: string | null;
    game?: string | null;
    inflowId?: string | null;
    mobiiId?: string | null;
  }
): Promise<ActionResult<{ id: string; warnings: string[] }>> {
  return runAction(async () => {
    const existingBox = await prisma.box.findUnique({
      where: { id: boxId },
      include: { window: true },
    });
    if (!existingBox) throw new Error('Box not found');

    const warnings: string[] = [];
    if (existingBox.window.region === 'UK') {
      if (!data.inflowId && data.inflowId !== undefined) warnings.push('UK boxes should have an Inflow ID');
      if (!data.mobiiId && data.mobiiId !== undefined) warnings.push('UK boxes should have a Mobii ID');
    }

    const box = await prisma.box.update({ where: { id: boxId }, data });
    return { id: box.id, warnings };
  }, 'Failed to update box');
}

export async function createBox(windowId: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const maxBox = await prisma.box.findFirst({
      where: { windowId },
      orderBy: { boxNumber: 'desc' },
    });
    const box = await prisma.box.create({
      data: { windowId, boxNumber: (maxBox?.boxNumber || 0) + 1 },
    });
    return { id: box.id };
  }, 'Failed to create box');
}

export async function deleteBox(boxId: string): Promise<ActionResult> {
  return runAction(() => prisma.box.delete({ where: { id: boxId } }), 'Failed to delete box');
}

export async function getMatchdays() {
  return prisma.matchday.findMany({
    include: matchdayInclude,
    orderBy: { number: 'asc' },
  });
}
