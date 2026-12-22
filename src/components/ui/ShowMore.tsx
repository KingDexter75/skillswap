import { useState } from 'react';

const STEP = 24;

/** N'affiche que le début d'une longue liste : des milliers d'éléments d'un coup figeraient un téléphone modeste. */
export const useShown = <T,>(list: T[], step = STEP) => {
  const [count, setCount] = useState(step);
  return { shown: list.slice(0, count), rest: Math.max(0, list.length - count), more: () => setCount((c) => c + step) };
};

export const ShowMore = ({ rest, more }: { rest: number; more: () => void }) =>
  rest > 0 ? <div className="p-4 text-center"><button type="button" className="btn btn-outline btn-sm" onClick={more}>Afficher plus ({rest})</button></div> : null;
