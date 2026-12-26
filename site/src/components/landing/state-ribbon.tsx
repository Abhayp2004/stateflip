"use client";

import { useEffect, useRef } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function ease(start: number, end: number, progress: number) {
  const t = clamp((progress - start) / (end - start));
  return t * t * (3 - 2 * t);
}

// Project a twisting sheet of fine strands onto the axis of the illustrations.
// Every coordinate comes from scroll progress so reversing retraces the same path.
function drawRibbon(ctx: CanvasRenderingContext2D, length: number, radius: number, progress: number) {
  const spread = radius * (1 - ease(.48, .94, progress));
  const intensity = ease(0, .24, progress) * (1 - ease(.68, 1, progress));
  if (!intensity) return;

  const light = ctx.createLinearGradient(0, 0, length, 0);
  const peak = .18 + .64 * ease(.12, .87, progress);
  light.addColorStop(0, "#ff4d1400");
  light.addColorStop(.08, "#ff4d1480");
  light.addColorStop(peak - .09, "#ff4d14");
  light.addColorStop(peak, "#ffc38d");
  light.addColorStop(peak + .09, "#ff4d14");
  light.addColorStop(.92, "#ff4d1480");
  light.addColorStop(1, "#ff4d1400");
  ctx.strokeStyle = light;
  ctx.lineWidth = .8;

  const steps = Math.ceil(length / 8);
  for (let i = -16; i <= 16; i++) {
    const strand = i / 16;
    ctx.globalAlpha = intensity * (.32 - .21 * Math.abs(strand));
    ctx.beginPath();
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      const angle = Math.PI * (4 * u - 1.6 * progress + .28 * strand);
      const depth = strand * Math.cos(angle);
      const offset = strand * Math.sin(angle) + .42 * Math.sin(angle * .75);
      ctx.lineTo(u * length, spread * offset / (1 + .2 * depth));
    }
    ctx.stroke();
  }
}

function animate(canvas: HTMLCanvasElement, gallery: HTMLElement, ctx: CanvasRenderingContext2D) {
  const art = gallery.querySelectorAll<SVGGElement>(".art-object");
  const card = gallery.querySelector<HTMLElement>(".study");
  const first = card?.querySelector<SVGSVGElement>(".state-art");
  if (!card || !first) return;
  let frame = 0;
  let previous = 0;
  let progress = 0;
  let length = 0;
  let radius = 0;
  let vertical = false;

  function target() {
    const height = window.innerHeight;
    return clamp((height - gallery.getBoundingClientRect().top) / (height * (vertical ? .78 : .65)));
  }

  function render() {
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    drawRibbon(ctx, length, radius, progress);

    art.forEach((object, index) => {
      const delay = index / art.length * (vertical ? .62 : .34);
      const remaining = 1 - ease(.06 + delay, .5 + delay, progress);
      object.style.translate = remaining ? `0 ${remaining * 12}%` : "";
      object.style.scale = remaining ? String(1 - remaining * .15) : "";
    });
  }

  function update(now: number) {
    frame = 0;
    const goal = target();
    if (progress === goal) return;
    const dt = previous ? now - previous : 16;
    previous = now;
    progress += (goal - progress) * (1 - Math.exp(-dt / 120));
    if (Math.abs(goal - progress) < .001) progress = goal;
    else frame = requestAnimationFrame(update);
    render();
  }

  function scroll() {
    if (frame) return;
    previous = 0;
    frame = requestAnimationFrame(update);
  }

  const resize = () => {
    const box = gallery.getBoundingClientRect();
    const icon = first.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio, 1.6);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    ctx.scale(dpr, dpr);
    vertical = card.offsetWidth > box.width / 2;
    if (vertical) {
      ctx.translate(icon.left - box.left + icon.width / 2, 0);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, icon.top - box.top + icon.height / 2);
    }
    length = vertical ? box.height : box.width;
    radius = icon.height * .32;
    progress = target();
    render();
  };

  // Stop sampling layout as soon as the gallery leaves the viewport.
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      window.addEventListener("scroll", scroll, { passive: true });
      scroll();
    } else {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
      frame = 0;
      progress = target();
      render();
    }
  });
  visibility.observe(gallery);
  const observer = new ResizeObserver(resize);
  observer.observe(gallery);
  window.addEventListener("resize", resize);
  return () => {
    visibility.disconnect();
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", scroll);
    window.removeEventListener("resize", resize);
    art.forEach(object => {
      object.style.translate = "";
      object.style.scale = "";
    });
    canvas.width = 0;
  };
}

export function StateRibbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const gallery = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !gallery || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = reduced.matches ? undefined : animate(canvas, gallery, ctx);
    };
    sync();
    reduced.addEventListener("change", sync);
    return () => {
      reduced.removeEventListener("change", sync);
      stop?.();
    };
  }, []);
  return <canvas className="state-ribbon" ref={ref} aria-hidden="true" />;
}
