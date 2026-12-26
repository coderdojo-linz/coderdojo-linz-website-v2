import { useEffect, useState } from 'react';

/** Answer.tsx announces the first answer to an event with this DOM event, because two islands share no state. */
export const FIRST_ANSWER = 'erste-antwort';

export default function OpenAnswers({ open }: { open: number }) {
  const [left, setLeft] = useState(open);
  useEffect(() => {
    const count = () => setLeft((n) => n - 1);
    document.addEventListener(FIRST_ANSWER, count);
    return () => document.removeEventListener(FIRST_ANSWER, count);
  }, []);
  return (
    <p className="mt-1 mb-0 text-ink-soft">
      {left > 0 ? `Bei ${left} ${left === 1 ? 'Termin' : 'Terminen'} fehlt noch deine Antwort.` : 'Du hast bei allen Terminen geantwortet.'}
    </p>
  );
}
