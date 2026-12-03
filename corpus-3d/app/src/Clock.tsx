import { useEffect, useRef, useState } from "react";

/** L'heure, et une aiguille qui tourne. */
export function Clock() {
  const [now, setNow] = useState(() => new Date());
  const hand = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (hand.current) hand.current.style.rotate = `${(Date.now() / 1000) * 6}deg`;
    }, 16);
    return () => clearInterval(timer);
  }, []);

  // place l'aiguille une fois la page affichée
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const box = hand.current?.getBoundingClientRect();
      if (box) document.documentElement.style.setProperty("--hand", `${box.height}px`);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <p>
      <span ref={hand} className="hand" />
      {now.toLocaleTimeString("fr-FR")}
    </p>
  );
}
