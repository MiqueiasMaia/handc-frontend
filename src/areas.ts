/**
 * The areas of the handC console, in navigation order, with their labels in both
 * languages. This file is the only place these labels live: the navigation reads
 * them from here, never from the translation files (the stroke project's pattern).
 */
export const AREAS = [
  { id: 'participants', label: { 'pt-BR': 'Participantes', en: 'Participants' } },
  { id: 'data', label: { 'pt-BR': 'Dados', en: 'Data' } },
  { id: 'analysis', label: { 'pt-BR': 'Análise', en: 'Analysis' } },
] as const;

/** One area's identifier, derived from {@link AREAS}. */
export type AreaId = (typeof AREAS)[number]['id'];

/** The area navigation's accessible name, in both languages. */
export const NAV_LABEL = { 'pt-BR': 'Navegação principal', en: 'Main navigation' } as const;

/** What is shown: an area, or a step under Participants (the capture, the analysis). */
export type FrameView = AreaId | 'capture' | 'analysis';

/** A view's label in `language`; the capture is a step under Participants. */
export function frameViewLabel(view: FrameView, language: 'pt-BR' | 'en'): string {
  if (view === 'capture') return language === 'en' ? 'Capture' : 'Captura';
  if (view === 'analysis') return language === 'en' ? 'Analysis' : 'Análise';
  return AREAS.find((area) => area.id === view)?.label[language] ?? '';
}
