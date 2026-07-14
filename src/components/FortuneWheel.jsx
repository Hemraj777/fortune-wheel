import { useState, useRef, useCallback, useEffect } from "react";
import { Settings, X, Sparkles, Check } from "lucide-react";

const COLORS = ["#C9A227", "#0F3D3E", "#7A1F2B", "#1B2A4A"];
const DEFAULT_NAMES = ["Player 1", "Player 2", "Player 3", "Player 4"];
const HISTORY_KEY = "fw_history";
const MAX_HISTORY = 30;

let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {}
  }
  if (audioCtx?.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playTick(volume = 0.15) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = "sine";
  osc.frequency.value = 1000 + Math.random() * 500;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);
  osc.start();
  osc.stop(ctx.currentTime + 0.025);
}

function playFanfare() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523, 659, 784, 1047, 1175, 1319, 1568];
  const times = [0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "triangle";
    osc.frequency.value = freq;
    const t = ctx.currentTime + times[i];
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

function startTickSequence() {
  const DURATION = 4200;
  let elapsed = 0;

  function tick() {
    if (elapsed >= DURATION) return;
    const progress = elapsed / DURATION;
    const vol = 0.12 + 0.08 * (1 - progress);
    playTick(vol);
    const interval = 50 + progress * progress * 280;
    elapsed += interval;
    setTimeout(tick, interval);
  }
  setTimeout(tick, 20);
}

export default function FortuneWheel() {
  const [names, setNames] = useState(DEFAULT_NAMES);
  const [enabled, setEnabled] = useState([true, true, true, true]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [enterAnim, setEnterAnim] = useState(true);
  const rotationRef = useRef(0);
  const wheelKeyRef = useRef(0);

  const activePlayers = names.filter((_, i) => enabled[i]);
  const activeColors = COLORS.filter((_, i) => enabled[i]);
  const n = activePlayers.length;
  const segAngle = 360 / n;

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const spinTo = useCallback(
    (index) => {
      if (spinning || n < 2) return;
      setResult(null);
      setShowResult(false);
      setSpinning(true);

      const targetCenter = index * segAngle + segAngle / 2;
      const jitter = (Math.random() - 0.5) * segAngle * 0.5;
      const currentMod = ((rotationRef.current % 360) + 360) % 360;
      const desiredMod = ((-targetCenter + jitter) % 360 + 360) % 360;
      const forwardDiff = ((desiredMod - currentMod) % 360 + 360) % 360;
      const extraSpins = 6 * 360;
      const newRotation = rotationRef.current + forwardDiff + extraSpins;

      rotationRef.current = newRotation;
      setRotation(newRotation);

      startTickSequence();

      window.setTimeout(() => {
        setSpinning(false);
        setResult(activePlayers[index]);
        setShowResult(true);
        setHistory((prev) =>
          [{ name: activePlayers[index], time: Date.now() }, ...prev].slice(
            0,
            MAX_HISTORY
          )
        );
        playFanfare();
      }, 4300);
    },
    [spinning, segAngle, activePlayers, n]
  );

  const handleScreenTap = (e) => {
    if (spinning || n < 2) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h / 2;
    const x = e.clientX;
    const y = e.clientY;

    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
    if (dist < 55) {
      const randomIndex = Math.floor(Math.random() * n);
      return spinTo(randomIndex);
    }

    const right = x > cx;
    const bottom = y > cy;

    let cheatIndex;
    if (bottom && right) cheatIndex = 0;
    else if (bottom && !right) cheatIndex = 1;
    else if (!bottom && right) cheatIndex = 2;
    else cheatIndex = 3;

    if (!enabled[cheatIndex]) {
      const randomIndex = Math.floor(Math.random() * n);
      return spinTo(randomIndex);
    }

    if (cheatIndex >= n) cheatIndex = n - 1;
    spinTo(cheatIndex);
  };

  const updateName = (i, value) => {
    setNames((prev) => {
      const copy = [...prev];
      copy[i] = value;
      return copy;
    });
  };

  const toggleEnabled = (i) => {
    setEnabled((prev) => {
      const copy = [...prev];
      copy[i] = !copy[i];
      if (copy.filter(Boolean).length < 2) {
        copy[i] = true;
      }
      return copy;
    });
  };

  const clearHistory = () => setHistory([]);

  const gradient = activePlayers
    .map((_, i) => {
      const start = (i / n) * 360;
      const end = ((i + 1) / n) * 360;
      return `${activeColors[i % activeColors.length]} ${start}deg ${end}deg`;
    })
    .join(", ");

  return (
    <div
      onClick={handleScreenTap}
      className="relative w-full min-h-screen overflow-hidden select-none flex flex-col"
      style={{
        background:
          "radial-gradient(ellipse at 50% 30%, #1a1410 0%, #0d0a08 50%, #050403 100%)",
      }}
    >
      {/* noise texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 35%, rgba(0,0,0,0.6) 100%)",
        }}
      />

      <style>{`
        @keyframes glow-pulse {
          0%, 100% { filter: drop-shadow(0 0 6px rgba(201,162,39,0.7)); }
          50% { filter: drop-shadow(0 0 20px rgba(201,162,39,1)); }
        }
        @keyframes wheel-enter {
          0% { opacity: 0; transform: scale(0.6) rotate(-60deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        .arrow-glow {
          animation: glow-pulse 0.8s ease-in-out infinite;
        }
        .wheel-enter {
          animation: wheel-enter 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>

      {/* header */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-5 flex-shrink-0">
        <div>
          <p
            className="text-[11px] tracking-[0.35em] uppercase"
            style={{ color: "#C9A227" }}
          >
            The Wheel of
          </p>
          <h1
            className="text-2xl font-semibold tracking-wide -mt-1"
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              color: "#F3E8C9",
            }}
          >
            Fortune
          </h1>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowSettings(true);
          }}
          className="w-10 h-10 rounded-full flex items-center justify-center border transition"
          style={{
            borderColor: "rgba(201,162,39,0.4)",
            background: "rgba(255,255,255,0.03)",
          }}
        >
          <Settings size={18} color="#C9A227" />
        </button>
      </div>

      {/* wheel */}
      <div className="relative z-10 flex-1 flex items-center justify-center -mt-6">
        <div
          className={`relative ${enterAnim ? "wheel-enter" : ""}`}
          style={{ width: 320, height: 320 }}
          onAnimationEnd={() => setEnterAnim(false)}
          key={wheelKeyRef.current}
        >
          {/* pointer */}
          <div
            className={`absolute z-20 ${spinning ? "arrow-glow" : ""}`}
            style={{
              top: -14,
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "14px solid transparent",
              borderRight: "14px solid transparent",
              borderTop: "24px solid #C9A227",
              filter: spinning
                ? "drop-shadow(0 0 12px rgba(201,162,39,0.9))"
                : "drop-shadow(0 0 6px rgba(201,162,39,0.7))",
              transition: "filter 0.3s",
            }}
          />

          {/* outer ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow:
                "0 0 0 6px #0d0a08, 0 0 0 8px rgba(201,162,39,0.4), 0 20px 60px rgba(0,0,0,0.6)",
            }}
          />

          {/* rotating wheel */}
          <div
            className="absolute inset-0 rounded-full overflow-hidden"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? "transform 4.2s cubic-bezier(0.12, 0.67, 0.15, 1)"
                : "none",
              background: `conic-gradient(from 0deg, ${gradient})`,
              boxShadow: "inset 0 0 40px rgba(0,0,0,0.5)",
            }}
          >
            {activePlayers.map((name, i) => {
              const center = i * segAngle + segAngle / 2;
              return (
                <div
                  key={i}
                  className="absolute inset-0 flex justify-center"
                  style={{ transform: `rotate(${center}deg)` }}
                >
                  <span
                    className="mt-3 text-[11px] font-semibold uppercase tracking-wide max-w-[70px] text-center leading-tight"
                    style={{
                      color: "#F3E8C9",
                      textShadow: "0 1px 3px rgba(0,0,0,0.6)",
                    }}
                  >
                    {name}
                  </span>
                </div>
              );
            })}
          </div>

          {/* hub */}
          <div
            className="absolute z-20 rounded-full flex items-center justify-center"
            style={{
              width: 54,
              height: 54,
              top: "50%",
              left: "50%",
              transform: "translate(-50%,-50%)",
              background:
                "radial-gradient(circle at 35% 30%, #F3E8C9, #C9A227 60%, #7a611a 100%)",
              boxShadow: spinning
                ? "0 0 20px rgba(201,162,39,0.8)"
                : "0 0 14px rgba(201,162,39,0.6)",
              transition: "box-shadow 0.3s",
            }}
          >
            <Sparkles size={18} color="#0d1b1c" />
          </div>
        </div>
      </div>

      {/* hint */}
      <div className="relative z-10 flex-shrink-0 text-center" style={{ marginBottom: history.length > 0 ? 4 : 16 }}>
        <p
          className="text-xs tracking-[0.25em] uppercase"
          style={{ color: "rgba(243,232,201,0.3)" }}
        >
          Tap to spin
        </p>
      </div>

      {/* history */}
      {history.length > 0 && (
        <div className="relative z-10 flex-shrink-0 pb-4 px-4">
          <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-sm mx-auto">
            {history.slice(0, 12).map((entry, i) => {
              const playerIdx = names.indexOf(entry.name);
              const color =
                playerIdx >= 0 ? COLORS[playerIdx % COLORS.length] : "#666";
              return (
                <div
                  key={entry.time}
                  className="rounded-full text-[10px] font-semibold uppercase tracking-wide truncate"
                  style={{
                    maxWidth: 80,
                    padding: "3px 10px",
                    background: `${color}22`,
                    border: `1px solid ${color}44`,
                    color: "#F3E8C9",
                  }}
                  title={entry.name}
                >
                  {entry.name}
                </div>
              );
            })}
            {history.length > 12 && (
              <span
                className="text-[10px]"
                style={{ color: "rgba(243,232,201,0.3)" }}
              >
                +{history.length - 12}
              </span>
            )}
          </div>
        </div>
      )}

      {/* result modal */}
      {showResult && result && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-30 flex items-center justify-center px-8"
          style={{ background: "rgba(5,4,3,0.8)" }}
        >
          <div
            className="w-full max-w-xs rounded-2xl p-8 text-center"
            style={{
              background: "linear-gradient(180deg, #1a1410 0%, #0d0a08 100%)",
              border: "1px solid rgba(201,162,39,0.4)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            }}
          >
            <p
              className="text-[11px] tracking-[0.3em] uppercase mb-2"
              style={{ color: "#C9A227" }}
            >
              The wheel has chosen
            </p>
            <h2
              className="text-3xl font-semibold mb-6"
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                color: "#F3E8C9",
              }}
            >
              {result}
            </h2>
            <button
              onClick={() => setShowResult(false)}
              className="w-full py-3 rounded-lg text-sm font-medium tracking-wide uppercase"
              style={{ background: "#C9A227", color: "#0d0a08" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* settings drawer */}
      {showSettings && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-40 flex items-end"
          style={{ background: "rgba(5,4,3,0.8)" }}
        >
          <div
            className="w-full rounded-t-3xl p-6 pb-8"
            style={{
              background: "linear-gradient(180deg, #1a1410 0%, #0d0a08 100%)",
              border: "1px solid rgba(201,162,39,0.3)",
              borderBottom: "none",
              maxHeight: "85vh",
              overflowY: "auto",
            }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3
                className="text-sm tracking-[0.25em] uppercase"
                style={{ color: "#C9A227" }}
              >
                Players
              </h3>
              <button onClick={() => setShowSettings(false)}>
                <X size={20} color="#F3E8C9" />
              </button>
            </div>

            <div className="space-y-3">
              {names.map((name, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-semibold"
                    style={{
                      background: COLORS[i % COLORS.length],
                      color: "#F3E8C9",
                      opacity: enabled[i] ? 1 : 0.35,
                    }}
                  >
                    {i + 1}
                  </div>
                  <input
                    value={name}
                    onChange={(e) => updateName(i, e.target.value)}
                    className="flex-1 rounded-lg px-3 py-2 text-sm outline-none"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: `1px solid ${
                        enabled[i]
                          ? "rgba(201,162,39,0.25)"
                          : "rgba(255,255,255,0.05)"
                      }`,
                      color: "#F3E8C9",
                      opacity: enabled[i] ? 1 : 0.4,
                    }}
                    maxLength={16}
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleEnabled(i);
                    }}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition flex-shrink-0"
                    style={{
                      border: `2px solid ${
                        enabled[i] ? "#C9A227" : "rgba(255,255,255,0.15)"
                      }`,
                      background: enabled[i]
                        ? "rgba(201,162,39,0.15)"
                        : "transparent",
                    }}
                  >
                    {enabled[i] && (
                      <Check size={14} color="#C9A227" strokeWidth={3} />
                    )}
                  </button>
                </div>
              ))}
            </div>

            {/* history section */}
            <div
              className="mt-5 pt-4"
              style={{
                borderTop: "1px dashed rgba(201,162,39,0.15)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4
                  className="text-[11px] tracking-[0.25em] uppercase"
                  style={{ color: "rgba(243,232,201,0.5)" }}
                >
                  History ({history.length})
                </h4>
                {history.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clearHistory();
                    }}
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: "rgba(201,162,39,0.5)" }}
                  >
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <p
                  className="text-[11px]"
                  style={{ color: "rgba(243,232,201,0.2)" }}
                >
                  No spins yet
                </p>
              ) : (
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {history.map((entry, i) => {
                    const playerIdx = names.indexOf(entry.name);
                    const color =
                      playerIdx >= 0
                        ? COLORS[playerIdx % COLORS.length]
                        : "#666";
                    return (
                      <div
                        key={entry.time}
                        className="flex items-center gap-2 text-[11px]"
                        style={{ color: "rgba(243,232,201,0.6)" }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ background: color }}
                        />
                        <span className="font-medium">{entry.name}</span>
                        <span style={{ color: "rgba(243,232,201,0.25)" }}>
                          &middot; #
                          {history.length - i}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              className="mt-4 pt-3 text-[11px] leading-relaxed text-center"
              style={{
                borderTop: "1px dashed rgba(201,162,39,0.15)",
                color: "rgba(243,232,201,0.25)",
              }}
            >
              {n} player{n !== 1 ? "s" : ""} active &middot; Tap center for
              random
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="w-full mt-4 py-3 rounded-lg text-sm font-medium tracking-wide uppercase"
              style={{ background: "#C9A227", color: "#0d0a08" }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
