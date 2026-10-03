import { KioskSlideKind, Prisma } from '@prisma/client';
import { prisma } from '../config/db';

export async function getActiveSlides() {
  return prisma.kioskAdSlide.findMany({
    where: { active: true },
    orderBy: { order: 'asc' },
  });
}

export async function getAllSlides() {
  return prisma.kioskAdSlide.findMany({ orderBy: { order: 'asc' } });
}

export interface SlideInput {
  kind: KioskSlideKind;
  order?: number;
  active?: boolean;
  durationMs?: number;
  heading: string;
  content?: Prisma.InputJsonValue | null;
}

function toJsonInput(content: Prisma.InputJsonValue | null | undefined) {
  if (content === null) return Prisma.JsonNull;
  return content;
}

export async function createSlide(data: SlideInput) {
  return prisma.kioskAdSlide.create({ data: { ...data, content: toJsonInput(data.content) } });
}

export async function updateSlide(id: string, data: Partial<SlideInput>) {
  const slide = await prisma.kioskAdSlide.findUnique({ where: { id } });
  if (!slide) throw Object.assign(new Error('Slide not found'), { status: 404 });
  return prisma.kioskAdSlide.update({
    where: { id },
    data: { ...data, content: data.content !== undefined ? toJsonInput(data.content) : undefined },
  });
}

export async function deleteSlide(id: string) {
  const slide = await prisma.kioskAdSlide.findUnique({ where: { id } });
  if (!slide) throw Object.assign(new Error('Slide not found'), { status: 404 });
  await prisma.kioskAdSlide.delete({ where: { id } });
}
