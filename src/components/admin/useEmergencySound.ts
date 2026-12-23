"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const defaults = { volume: 65, repeat: 30 };
type Preferences = typeof defaults;

function readPreferences(key: string): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    // Ignore legacy disabled, mute, zero volume and play-once preferences.
    return {
      volume: Number.isInteger(value?.volume) && value.volume >= 1 && value.volume <= 100 ? value.volume : 65,
      repeat: [15, 30, 60].includes(value?.repeat) ? value.repeat : 30,
    };
  } catch {
    return defaults;
  }
}

export function useEmergencySound(user: string, event: string | null, revoked: boolean) {
  const key = "emergency-sound-" + user;
  const [prefs, setPrefs] = useState(defaults);
  const [ready, setReady] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);
  const tone = useRef<OscillatorNode | null>(null);
  const last = useRef({ event: "", time: 0 });
  const stop = useCallback(() => {
    tone.current?.disconnect();
    tone.current?.stop();
    tone.current = null;
  }, []);

  useEffect(() => {
    if (revoked) return;
    const load = () => setPrefs(readPreferences(key));
    load();
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === key) load();
    };
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      stop();
      if (audio.current) {
        audio.current.onstatechange = null;
        void audio.current.close();
      }
      audio.current = null;
      output.current = null;
    };
  }, [key, revoked, stop]);

  const play = useCallback(() => {
    const ctx = audio.current;
    if (!ctx || !output.current || ctx.state !== "running") return false;
    try {
      stop();
      const source = ctx.createOscillator();
      const envelope = ctx.createGain();
      const now = ctx.currentTime;
      // Three alternating sweeps with a short attack and release to avoid clicks.
      source.frequency.setValueAtTime(530, now);
      for (let i = 0; i < 3; i++) {
        source.frequency.linearRampToValueAtTime(1040, now + i * 0.8 + 0.4);
        source.frequency.linearRampToValueAtTime(530, now + i * 0.8 + 0.8);
      }
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(0.16, now + 0.04);
      envelope.gain.setValueAtTime(0.16, now + 2.25);
      envelope.gain.linearRampToValueAtTime(0, now + 2.4);
      source.connect(envelope).connect(output.current);
      tone.current = source;
      source.onended = () => {
        if (tone.current === source) tone.current = null;
      };
      source.start();
      source.stop(now + 2.4);
      return true;
    } catch {
      setReady(false);
      return false;
    }
  }, [stop]);

  function update(change: Partial<Preferences>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }

  const unlock = useCallback(async (test = false) => {
    try {
      const ctx = (audio.current ??= new AudioContext());
      if (!output.current) {
        output.current = ctx.createGain();
        output.current.connect(ctx.destination);
      }
      output.current.gain.value = prefs.volume / 100;
      ctx.onstatechange = () => setReady(ctx.state === "running");
      await ctx.resume();
      if (ctx !== audio.current) return;
      setReady(ctx.state === "running");
      if (test) play();
    } catch {
      setReady(false);
    }
  }, [play, prefs.volume]);

  useEffect(() => {
    if (revoked || ready) return;
    // Autoplay may be suspended until a trusted interaction anywhere in the workspace.
    const activate = () => { void unlock(); };
    activate();
    window.addEventListener("click", activate, true);
    window.addEventListener("keydown", activate, true);
    return () => {
      window.removeEventListener("click", activate, true);
      window.removeEventListener("keydown", activate, true);
    };
  }, [ready, revoked, unlock]);

  useEffect(() => {
    if (output.current) output.current.gain.value = prefs.volume / 100;
    if (!ready || !event) stop();
  }, [ready, event, prefs.volume, stop]);

  useEffect(() => {
    if (!ready || !event || revoked) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const slot = key + "-played";
    // Serialize the read/play/write decision across tabs. Only timestamps are shared.
    const check = () => {
      if (disposed) return;
      let previous = last.current;
      try {
        const stored = JSON.parse(localStorage.getItem(slot) || "null");
        if (stored?.time > previous.time) previous = stored;
      } catch {}
      // After a reload the newest request may already have been acknowledged.
      // Keep the reminder cadence for older pending requests without replaying them.
      const newest = previous.event > event ? previous.event : event;
      const interval = prefs.repeat * 1000;
      const now = Date.now();
      if (previous.event !== newest || now >= previous.time + interval) {
        if (!play()) return;
        previous = { event: newest, time: now };
        last.current = previous;
        try { localStorage.setItem(slot, JSON.stringify(previous)); } catch {}
      }
      timer = setTimeout(schedule, Math.max(100, previous.time + interval - now));
    };
    function schedule() {
      if (navigator.locks) void navigator.locks.request(slot, check).catch(check);
      else check();
    }
    schedule();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [ready, event, revoked, key, prefs.repeat, play]);

  return { prefs, update, unlock, ready };
}
