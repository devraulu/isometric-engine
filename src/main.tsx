import { Stars } from "./stars";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Engine } from "./engine";
import "./style.css";
function StarRun() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const game = new Stars();
    const stop = new Engine(game).start(canvas.current!);
    const down = (e: KeyboardEvent) => game.keys.add(e.key);
    const up = (e: KeyboardEvent) => game.keys.delete(e.key);
    const clear = () => game.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      stop();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);
  return (
    <>
      <canvas ref={canvas} />
      <header>
        <strong>Star Run</strong>Use arrow keys to collect stars.
        <a href="?demo=stars">Restart</a>
      </header>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<StarRun />);
