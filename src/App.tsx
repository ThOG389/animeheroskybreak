import { useEffect, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  ArrowUp,
  Dumbbell,
  Gamepad2,
  Joystick,
  Maximize,
  Minimize,
  Swords,
  Volume2,
  VolumeX,
} from "lucide-react";

const modes = [
  { id: "arcade", name: "Arcade", icon: Joystick },
  { id: "versus", name: "Versus", icon: Swords },
  { id: "training", name: "Training", icon: Dumbbell },
  { id: "controls", name: "Controls", icon: Gamepad2 },
];

function Fighters() {
  return (
    <div className="splash absolute inset-0 pointer-events-none" aria-hidden="true">
      <div className="sky absolute inset-0" />
      <div className="sun absolute inset-0" />
      <div className="heroes">
        {["ichigo", "luffy", "goku", "naruto"].map((hero) => (
          <img key={hero} draggable={false} className={"art art-" + hero} src={`./images/${hero}.svg`} alt="" />
        ))}
        <div className="vortex" />
        <svg className="art glints" viewBox="0 0 1200 1080" fill="#fff9cd">
          <path d="M81 427l24-3 6-21 2 20 26-1-26 5-4 16-2-15ZM563 346l74-11 14-21-4 18 90-8-96 14-20 31 8-28ZM974 772l64-27 2-14 5 10 64-22-65 28-3 21-6-18Z" />
          <path d="M0 530l142-73-67 39ZM1029 988l171-106v9Zm125-205 46-35v14Zm-91-475 101-53-35 26ZM111 747l69-27-25 17Zm584 294 193-82-84 41Z" />
        </svg>
      </div>
      <div className="foreground absolute inset-0" />
      <div className="sparks absolute inset-0">
        {Array.from({ length: 32 }, (_, n) => (
          <i
            key={n}
            style={
              {
                left: ((n * 47.1 + 4) % 102) + "%",
                top: ((n * 59.36 + 12) % 113) + "%",
                animationDelay: `${-n * 1.619}s`,
                animationDuration: `${3.8 + (n % 6) * 0.75}s`,
                "--size": 0.5 + (n % 5) * 0.24,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}

function ModeInk() {
  return (
    <svg aria-hidden="true" className="mode-ink" viewBox="0 0 540 100" preserveAspectRatio="none" fill="none">
      <path
        className="ink-body"
        d="M25 5 511 1 494 8 528 7 504 20 539 20 474 33 506 31 489 42 528 39 486 54 510 52 495 65 516 67 462 77 507 77 473 87 521 90 5 96Z"
      />
      <path
        className="ink-streak"
        d="M0 78 15 6H7ZM17 29l3-25 91-1ZM302 98l168-8 51 3ZM500 78l17-7 15 2Zm9-20 16-7-6 6ZM497 31l16-4-4 4ZM426 5l110-5-46 6Z"
      />
      <path
        className="ink-cut"
        d="M18 8 80 7 15 13Zm4 8 7-4-13 16ZM8 83l44-3-43 7ZM12 87l118 1-125 7Zm307 5L470 86l42-7 19 7ZM469 15l65-7-3 16-72 6 32-8Zm23 38 48-16v28ZM452 70l75-18-8 10Z"
      />
    </svg>
  );
}

function Title() {
  return (
    <section id="title" className="screen" aria-label="Title menu">
      <Fighters />
      <h1 className="wordmark">
        <img alt="Skybreak" draggable={false} src="./images/skybreak.svg" />
      </h1>
      <div className="mode-block">
        <nav id="modes" aria-label="Game modes">
          {modes.map(({ id, icon: Icon, name }, index) => (
            <button data-mode={id} className={index === 0 ? "active" : ""} key={id}>
              <ModeInk />
              <Icon className="mode-icon" aria-hidden="true" strokeWidth={2.6} />
              <span>{name}</span>
              <svg className="mode-mark" aria-hidden="true" viewBox="0 0 42 32" fill="currentColor">
                <path d="M0 0H12L25 16 12 32H0L13 16ZM17 0H29L42 16 29 32H17L30 16Z" />
              </svg>
            </button>
          ))}
        </nav>
        <p id="mode-summary" aria-live="polite">
          Defeat all three rivals in a row.
        </p>
      </div>
      <div className="input-help">
        <kbd aria-label="Up">
          <ArrowUp />
        </kbd>
        <kbd aria-label="Down">
          <ArrowDown />
        </kbd>{" "}
        Navigate <kbd>Enter</kbd> Select
      </div>
    </section>
  );
}

function ScreenToggle() {
  const [full, setFull] = useState(false);
  const [canExpand, setCanExpand] = useState(Boolean(document.fullscreenEnabled));
  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setCanExpand(false);
    }
  }

  if (!canExpand) return null;
  const label = full ? "Exit fullscreen" : "Fullscreen";
  return (
    <button id="expand" className="corner-action" aria-label={label} title={label} onClick={toggle}>
      {full ? <Minimize /> : <Maximize />}
    </button>
  );
}

function Select() {
  return (
    <section id="select" className="screen paper" aria-label="Fighter select" hidden>
      <div
        id="turn"
        role="slider"
        tabIndex={0}
        aria-label="Rotate fighter"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={0}
      >
        <span>&#8596; &nbsp; Drag to rotate</span>
      </div>
      <div className="select-body">
        <header>
          <button className="back" data-back>
            Back
          </button>
          <button id="format" aria-pressed="false" title="Switch between Quick duel and Best of 3 (T)" hidden>
            Quick duel
          </button>
          <strong id="mode-name" />
        </header>
        <div className="selection-tabs">
          <h2>Choose</h2>{" "}
          <button data-side="0" aria-label="Your fighter">
            Fighter
          </button>{" "}
          <button id="rival-tab" data-side="1">
            Rival
          </button>
          <div id="lineup" />
        </div>
        <div id="roster" aria-label="Fighters" />
        <div className="poses">
          <button id="zoom-preview" title="Close-up (1)">
            Close-up
          </button>
          <button id="move-preview" title="Signature pose (2)" />
          <button id="power-preview" title="Power up (4)" />
        </div>
        <div id="graphics-alert">
          <p id="graphics-error" role="alert" />
          <button id="retry-select" type="button">
            Retry
          </button>
        </div>
        <div className="options">
          <div id="difficulty" role="group">
            {["easy", "normal", "hard", "clash", "guard"].map((item, i) => (
              <button key={item} data-diff={item} hidden={i > 2}>
                {item}
              </button>
            ))}
          </div>
          <button id="start" className="primary">
            Fight
          </button>
        </div>
      </div>
      <div className="bio">
        <div className="ribbon" id="style" />
        <h2 id="name" />
        <p id="trait" />
      </div>
    </section>
  );
}

function Arena() {
  return (
    <section id="fight" className="screen" aria-label="Duel" hidden>
      <div id="destination" aria-hidden="true" hidden />
      <div id="hud">
        <div id="hud-left" className="bars" />
        <button id="pause" aria-label="Pause">
          <i />
        </button>
        <div id="hud-right" className="bars cpu" />
      </div>
      <div id="fight-label" />
      <div id="banner" aria-live="polite" />
      <div id="combo" />
      <div id="techniques">
        <span />
        <span />
      </div>
      <div id="clash" hidden>
        <h2>Beam clash</h2>
        <div>
          <b />
        </div>
      </div>
      <div id="fight-bottom">
        <div id="feedback" />
        <div id="lesson" hidden>
          <small />
          <strong aria-live="polite" />
        </div>
        <div id="keys" role="group" aria-label="Fight controls" />
      </div>
      <div id="touch" aria-label="Touch controls">
        <div id="move" aria-label="Move stick">
          <i />
        </div>
        <div className="flight">
          <button data-hold="ascend" aria-label="Fly up">
            &#8593;
          </button>
          <button data-hold="descend" aria-label="Fly down">
            &#8595;
          </button>
        </div>
        <div className="pad">
          <button data-hold="melee" className="strike">
            Strike
          </button>
          <button data-hold="blast" className="bolt">
            Bolt
          </button>
          <button data-hold="special" className="beam">
            Beam
          </button>
          <button data-hold="guard" className="block">
            Guard
          </button>
          <button data-hold="dash" className="dash">
            Dash
          </button>
          <button data-hold="charge" className="charge">
            Charge
          </button>
        </div>
        <button data-hold="awaken" className="power-btn">
          Awaken
        </button>
      </div>
    </section>
  );
}

function MatchMenus() {
  return (
    <>
      <section id="result" className="screen paper" aria-label="Result" hidden>
        <div className="result-body">
          <div className="ribbon" id="outcome-mode" />
          <h2 id="outcome" />
          <p id="outcome-stats" />
          <div id="route" hidden />
          <nav className="menu" id="postfight">
            <button id="again" />
            <button id="reselect">Fighter select</button>
            <button data-home>Title menu</button>
          </nav>
        </div>
      </section>
      <div id="modal" hidden>
        <section id="paused" role="dialog" aria-label="Pause menu" hidden>
          <h2>Paused</h2>
          <nav className="menu" id="midfight">
            <button id="resume">Resume</button>
            <button id="how">Controls</button>
            <button id="restart">Restart fight</button>
            <button id="change">Fighter select</button>
            <button data-home>Title menu</button>
          </nav>
        </section>
        <section id="controls" role="dialog" aria-label="Controls" hidden>
          <header>
            <h2>Controls</h2>
            <button className="back" data-back>
              Back
            </button>
          </header>
          <div id="desktop-layout" hidden />
          <div id="move-list" />
          <p>
            Guard just before impact to deflect. When beams clash, tap Strike repeatedly. Choose Clash in Training
            to practice.
          </p>
        </section>
      </div>
    </>
  );
}

export default function App() {
  useEffect(() => {
    // The pinned Skybreak module owns the frame loop and its DOM once mounted.
    if (document.getElementById("skybreak-engine")) return;
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      window.addEventListener(
        "skybreak:ready",
        () => {
          void navigator.serviceWorker.register("./worker.js").catch(() => {
            // Offline installation is optional on embedded or restricted origins.
          });
        },
        { once: true },
      );
    }
    const entry = document.createElement("script");
    entry.id = "skybreak-engine";
    entry.type = "module";
    entry.src = "./skybreak.js";
    entry.onerror = () => {
      const game = document.getElementById("game");
      const loading = document.getElementById("loading");
      const title = document.getElementById("title");
      const progress = loading?.querySelector<HTMLElement>(".progress");
      const text = loading?.querySelector<HTMLElement>(".loader-text");
      const retry = document.getElementById("retry");
      const home = loading?.querySelector<HTMLElement>("[data-home]");
      if (game) {
        game.dataset.scene = "loading";
        game.dataset.ready = "failed";
      }
      if (title) title.hidden = true;
      if (loading) loading.hidden = false;
      if (progress) progress.hidden = true;
      if (text) text.textContent = "The game engine could not load. Serve the built directory over HTTP and try again.";
      if (home) home.hidden = true;
      if (retry) {
        retry.hidden = false;
        retry.onclick = () => location.reload();
      }
    };
    document.body.append(entry);
  }, []);

  return (
    <main id="game" data-scene="title" data-ready="loading">
      <div className="stage">
        <div className="speed" />
        <img alt="" id="preview-art" />
        <div id="loading-status" aria-live="polite">
          Loading arena
        </div>
        <canvas id="scene" aria-label="Skybreak 3D arena" />
      </div>
      <section id="loading" className="screen" aria-live="polite" hidden>
        <img className="loading-logo" src="./images/skybreak.svg" alt="Skybreak" />
        <div className="progress">
          <i />
        </div>
        <div className="loader-text">Loading arena</div>
        <button className="primary" id="retry" hidden>
          Try again
        </button>
        <button className="back" data-home>
          Title menu
        </button>
      </section>
      <Title />
      <Select />
      <Arena />
      <MatchMenus />
      <div className="corner-actions">
        <button className="corner-action" id="sound" aria-label="Mute audio" title="Mute audio">
          <Volume2 className="volume-on" />
          <VolumeX className="volume-off" />
        </button>
        <ScreenToggle />
      </div>
    </main>
  );
}
