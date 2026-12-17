import React, { useEffect, useRef, useState } from "react";
import { Engine } from "./engine";
import { unproject } from "./engine/iso";
import { Arcade, builds, supply, type Tool } from "./city/arcade";
import { biomes, type Biome } from "./city/biomes";
export function ArcadeUI() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [game] = useState(() => new Arcade());
  const [engine] = useState(() => new Engine(game));
  const [, refresh] = useState(0);
  const sync = () => refresh((n) => n + 1);
  const [message, say] = useState("");
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => say(""), 1600);
    return () => clearTimeout(id);
  }, [message]);
  const drawing = useRef<number | undefined>(undefined);
  useEffect(() => {
    engine.canPan = (e) => !game.architect || e.button !== 0 || e.shiftKey;
    const stop = engine.start(canvas.current!);
    const timer = setInterval(() => {
      game.update();
      sync();
    }, 200);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        game.clearPlan();
        say("");
        sync();
      }
      if (
        e.key === "Enter" &&
        game.architect &&
        game.plan.size &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        say(game.confirm());
        sync();
      }
      if (e.key === "1" || e.key === "2") {
        game.choose(e.key === "1" ? "Road" : "Residential");
        say("");
        sync();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      stop();
      clearInterval(timer);
      window.removeEventListener("keydown", key);
    };
  }, [engine, game]);
  function pick(e: React.PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return unproject(
      engine.x + (e.clientX - box.left - box.width / 2) / engine.zoom,
      engine.y + (e.clientY - box.top - box.height / 2) / engine.zoom,
    ).map(Math.floor);
  }
  function restart() {
    engine.reset();
    engine.home();
    say("");
    sync();
  }
  const t = game.remaining;
  return (
    <>
      <canvas
        ref={canvas}
        className={game.architect ? "planning" : ""}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!game.architect || e.button !== 0 || e.shiftKey || !e.isPrimary)
            return;
          const [x, y] = pick(e);
          drawing.current = e.pointerId;
          game.begin(x, y);
          say(game.locationError(x, y));
          sync();
        }}
        onPointerMove={(e) => {
          const [x, y] = pick(e);
          if (game.hover?.[0] === x && game.hover[1] === y) return;
          game.hover = [x, y];
          if (drawing.current === e.pointerId) {
            game.extend(x, y);
            say("");
            sync();
          }
        }}
        onPointerLeave={() => (game.hover = undefined)}
        onPointerCancel={() => {
          game.end(true);
          drawing.current = undefined;
          sync();
        }}
        onPointerUp={(e) => {
          if (drawing.current !== e.pointerId) return;
          const [x, y] = pick(e);
          game.extend(x, y);
          game.end();
          drawing.current = undefined;
          sync();
        }}
      />
      <header>
        <strong>Blockwork · Arcade</strong>
        <div className="score">
          {Math.floor(t / 60)}:{String(t % 60).padStart(2, "0")}　
          {game.score.toLocaleString()} residents
        </div>
        <small>
          {game.homes} homes · {game.roads} roads · 512 × 512
        </small>
        <div className="materials">
          {game.materials} materials{" "}
          {game.deadline && t > 0 ? " · +" + supply.perSecond + "/s" : ""}
        </div>
        <small>{game.building} under construction</small>
        <select
          aria-label="Region"
          value={game.biome}
          onChange={(e) => {
            game.biome = e.target.value as Biome;
            sync();
          }}
        >
          {Object.entries(biomes).map(([key, b]) => (
            <option key={key} value={key}>
              {b.region}
            </option>
          ))}
        </select>
        <a href="?demo=city">Simulation lab ↗</a>
      </header>
      {game.architect ? (
        <div className="blueprint">
          <div>
            <strong>Architect</strong> · {game.tileCount}{" "}
            {game.tileCount === 1 ? "tile" : "tiles"} · {game.cost} materials
          </div>
          {game.tool === "Residential" && (
            <div className="footprints">
              {[false, true].map((big) => (
                <button
                  key={String(big)}
                  aria-pressed={game.large === big}
                  onClick={() => {
                    game.choose("Residential", big);
                    say("");
                    sync();
                  }}
                >
                  {big ? "2×2 house" : "1×1 homes"}
                </button>
              ))}
            </div>
          )}
          <small>
            {message ||
              (game.plan.size
                ? game.planError ||
                  "Tap selected tiles to remove · Shift-drag to pan"
                : game.tool === "Road"
                  ? "Drag a road · Confirm to start construction"
                  : game.large
                    ? "Select a corner beside a road · 60 materials"
                    : "Drag across lots beside completed roads")}
          </small>
          <div className="keys">
            <i />
            Available
            <i />
            Blocked
            <i />
            Planned
          </div>
          <div>
            <button
              disabled={!game.plan.size}
              onClick={() => {
                game.clearPlan();
                say("");
                sync();
              }}
            >
              Clear
            </button>
            <button
              className="build"
              disabled={!!game.planError}
              onClick={() => {
                say(game.confirm());
                sync();
              }}
            >
              Build {game.plan.size || ""}
            </button>
          </div>
        </div>
      ) : (
        <div className="guide">Drag to pan · Choose a tool to plan</div>
      )}
      <footer>
        <button
          aria-pressed={!game.architect}
          onClick={() => {
            game.architect = false;
            game.end();
            sync();
          }}
        >
          Pan
        </button>
        {(["Road", "Residential"] as Tool[]).map((tool, i) => (
          <button
            key={tool}
            aria-pressed={game.architect && game.tool === tool}
            onClick={() => {
              game.choose(tool, tool === "Residential" && game.large);
              say("");
              sync();
            }}
          >
            {i + 1} {tool}
            <small className="cost">
              {builds[tool].cost} mats · {builds[tool].seconds}s
            </small>
          </button>
        ))}
        <b />
        <button aria-label="Zoom out" onClick={() => engine.scale(0.8)}>
          −
        </button>
        <button onClick={() => engine.home()}>Center</button>
        <button aria-label="Zoom in" onClick={() => engine.scale(1.25)}>
          +
        </button>
      </footer>
      {!t && (
        <div className="finish">
          <section>
            <strong>Time’s up</strong>
            <div>
              {game.score.toLocaleString()} residents · {game.homes} homes
            </div>
            <button onClick={restart}>Play again</button>
            <a href="?demo=city">Simulation lab</a>
          </section>
        </div>
      )}
    </>
  );
}
