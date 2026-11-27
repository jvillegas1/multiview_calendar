import type { Prisma } from '@prisma/client';

export const matchdayInclude = {
  competition: true,
  days: {
    include: {
      windows: {
        include: { boxes: { orderBy: { boxNumber: 'asc' as const } } },
        orderBy: { createdAt: 'asc' as const },
      },
    },
    orderBy: { dayNumber: 'asc' as const },
  },
} satisfies Prisma.MatchdayInclude;

export type Matchday = Prisma.MatchdayGetPayload<{ include: typeof matchdayInclude }>;
export type Day = Matchday['days'][number];
export type Window = Day['windows'][number];
export type Box = Window['boxes'][number];
