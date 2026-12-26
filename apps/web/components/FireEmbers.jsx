"use client";

import { useEffect, useRef } from "react";

const COLORS = ["255, 51, 0", "255, 102, 0", "255, 153, 0", "255, 200, 0", "220, 60, 0"];
const COUNT = 90;
const SPRITE = 32;

const between = (min, max) => Math.random() * (max - min) + min;

/** Her renk bir kez çizilir; karelerde hazır resim kopyalanır. */
function createSprites() {
  return COLORS.map((color) => {
    const sprite = Object.assign(document.createElement("canvas"), { width: SPRITE, height: SPRITE });
    const context = sprite.getContext("2d");
    const glow = context.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
    glow.addColorStop(0, `rgba(${color}, 1)`);
    glow.addColorStop(0.25, `rgba(${color}, 0.9)`);
    glow.addColorStop(0.4, `rgba(${color}, 0.35)`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, SPRITE, SPRITE);
    return sprite;
  });
}

function reset(ember, width, height, deaths) {
  const intensity = deaths > 100 ? 1.8 : deaths > 50 ? 1.4 : 1;
  ember.x = between(0, width);
  ember.y = between(0, height);
  ember.size = between(1, 3.5) * between(5, 10) * (intensity > 1 ? 1.2 : 1);
  ember.vx = between(-0.3, 0.3) * intensity;
  ember.vy = between(-1.2, -0.4) * intensity;
  ember.opacity = between(0.2, 1);
  ember.fade = between(0.002, 0.006) * (intensity > 1 ? 1.5 : 1);
  ember.sprite = deaths > 100 && Math.random() > 0.4 ? 0 : Math.floor(Math.random() * COLORS.length);
  return ember;
}

/** Arka plandaki közler; ölüm sayısı arttıkça kızışır. Sekme gizliyken durur, hareketi azalt tercihinde hiç çalışmaz. */
export default function FireEmbers({ deaths = 0 }) {
  const canvasRef = useRef(null);
  const deathsRef = useRef(deaths);

  useEffect(() => {
    deathsRef.current = deaths;
  }, [deaths]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-width: 768px)");
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const sprites = createSprites();
    let embers = [];
    let frame = 0;
    let previous = 0;

    const draw = (time) => {
      // Hız ekranın yenileme hızına bağlı olmasın.
      const step = Math.min((time - previous) / 16.7, 3) || 1;
      previous = time;
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const ember of embers) {
        ember.x += (ember.vx + Math.sin(ember.y * 0.02) * 0.3) * step;
        ember.y += ember.vy * step;
        ember.opacity -= ember.fade * step;
        if (ember.opacity <= 0 || ember.y < -20) reset(ember, canvas.width, canvas.height, deathsRef.current);
        context.globalAlpha = ember.opacity;
        context.drawImage(sprites[ember.sprite], ember.x - ember.size / 2, ember.y - ember.size / 2, ember.size, ember.size);
      }
      frame = requestAnimationFrame(draw);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      if (!motion.matches || document.hidden) return;
      if (!embers.length) embers = Array.from({ length: COUNT }, () => reset({}, canvas.width, canvas.height, deathsRef.current));
      frame = requestAnimationFrame(draw);
    };

    update();
    addEventListener("resize", update);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", update);
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 hidden size-full md:block" />;
}
