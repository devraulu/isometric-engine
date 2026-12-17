import { ArcadeUI } from "./ArcadeUI";
import { Stars } from "./stars";
import { City } from "./city/game";
import { biomes, type Biome } from "./city/biomes";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Engine } from "./engine";
import "./style.css";
function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [city] = useState(() => new City());
  const [engine] = useState(() => new Engine(city));
  const [walkers, setWalkers] = useState(city.walkers);
  const [stats, setStats] = useState("Starting city…");
  const [paused, pause] = useState(false),
    [speed, setSpeed] = useState(1);
  const [time, setTime] = useState(0);
  useEffect(
    () =>
      engine.start(canvas.current!, (value) => {
        setStats(city.stats(value));
        setTime(Math.floor(engine.clock.simulation));
      }),
    [engine],
  );
  return (
    <>
      <canvas ref={canvas} />
      <header>
        <strong>Blockwork</strong>
        <a href="?demo=arcade">Play Arcade ↗</a>
        <a href="?demo=stars">Play Star Run ↗</a>
        <small>{stats}</small>
        <details open>
          <summary>Simulation lab</summary>
          <section>
            <label>
              Biome
              <select
                defaultValue={city.biome}
                onChange={(e) => (city.biome = e.target.value as Biome)}
              >
                {Object.keys(biomes).map((name) => (
                  <option key={name} value={name}>
                    {biomes[name as Biome].region}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Growth
              <select
                defaultValue="1"
                onChange={(e) => (city.growthRate = Number(e.target.value))}
              >
                {[0, 1, 5, 20].map((rate) => (
                  <option key={rate} value={rate}>
                    {rate ? rate + "×" : "Off"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Pedestrians per 36 blocks <output>{walkers}</output>
              <input
                type="range"
                min="0"
                max="1080"
                step="12"
                value={walkers}
                onChange={(e) =>
                  setWalkers((city.walkers = Number(e.target.value)))
                }
              />
            </label>
            <div>
              <button onClick={() => engine.skip(60)}>+1 min</button>
              <button onClick={() => engine.skip(300)}>+5 min</button>
              <button onClick={() => engine.reset()}>Restart</button>
            </div>
            <small>
              Simulated time · {Math.floor(time / 60)}m {Math.floor(time % 60)}s
            </small>
          </section>
        </details>
      </header>
      <aside>
        <span>Residential</span>
        <span>Commercial</span>
        <span>Industrial</span>
      </aside>
      <footer>
        <button onClick={() => pause((engine.clock.paused = !paused))}>
          {paused ? "▶ Play" : "Ⅱ Pause"}
        </button>
        {[1, 2, 4].map((s) => (
          <button
            key={s}
            aria-pressed={speed === s}
            onClick={() => setSpeed((engine.clock.speed = s))}
          >
            {s}×
          </button>
        ))}
        <b />
        <button aria-label="Zoom out" onClick={() => engine.scale(0.8)}>
          −
        </button>
        <button onClick={() => engine.home()}>Reset view</button>
        <button aria-label="Zoom in" onClick={() => engine.scale(1.25)}>
          +
        </button>
      </footer>
    </>
  );
}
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
        <a href="?demo=city">Back to city</a>
      </header>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).get("demo") === "stars" ? (
    <StarRun />
  ) : new URLSearchParams(location.search).get("demo") === "city" ? (
    <App />
  ) : (
    <ArcadeUI />
  ),
);
