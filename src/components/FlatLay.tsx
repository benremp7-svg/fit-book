import { memo, useId, useMemo } from 'react';
import type { Outfit } from '../data/types';
import { flatLayLabel, flatLayMarkup } from './flatlayEngine';

interface Props {
  outfit: Outfit;
  /** Optional prefix so the same outfit can appear twice on a page (cover, tiles). */
  idPrefix?: string;
  className?: string;
}

/** Drawn flat-lay mockup of an outfit. Every pattern, clip and filter id is unique per instance. */
export const FlatLay = memo(function FlatLay({ outfit, idPrefix = 'fl', className }: Props) {
  const rid = useId();
  const u = `${idPrefix}${outfit.number}${rid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const html = useMemo(() => flatLayMarkup(outfit, u), [outfit, u]);
  return (
    <svg
      viewBox="0 0 260 290"
      role="img"
      aria-label={flatLayLabel(outfit)}
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});
