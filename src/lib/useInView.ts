import { useEffect, useRef, useState } from 'react';

type Cb = (visible: boolean) => void;
const callbacks = new WeakMap<Element, Cb>();
const observers = new Map<string, IntersectionObserver>();

function observer(margin: string) {
  let io = observers.get(margin);
  if (!io) {
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => callbacks.get(e.target)?.(e.isIntersecting)),
      { rootMargin: margin },
    );
    observers.set(margin, io);
  }
  return io;
}

/** True once the element has come within `margin` of the viewport. Stays true. */
export function useInView<T extends Element>(margin = '300px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = observer(margin);
    callbacks.set(el, (v) => {
      if (v) {
        setSeen(true);
        io.unobserve(el);
      }
    });
    io.observe(el);
    return () => io.unobserve(el);
  }, [margin, seen]);
  return [ref, seen] as const;
}
