import { agentById } from "./catalog";
import { BRIDGE } from "./brain";
import { describeError, diag } from "./diag";

type Recognition = {
  onstart?: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onspeechend?: (() => void) | null;
  onnomatch?: (() => void) | null;
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

const RecognitionCtor = (): (new () => Recognition) | undefined =>
  (globalThis as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition ??
  (globalThis as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;

export type ListenHandlers = {
  onInterim(text: string): void;
  onFinal(text: string): void;
  onLevel(level: number): void;
  /** `refused`: the app hosting the page won't run speech recognition (Buzz, for one, has no speech permission), so it
   * isn't tried again; the caller can record for the bridge or hand over to the system's dictation instead. */
  onEnd(error?: string, refused?: boolean): void;
};

let recognitionRefused = false;

/** Whether listen() can turn speech into text here: speech recognition the app allows, or the bridge's speech to text.
 * When it can't, the person can still speak with the system's dictation into the message box. */
export const canTranscribe = (bridgeOnline: boolean) => (!!RecognitionCtor() && !recognitionRefused) || bridgeOnline;

/** Which way the talk button will turn speech into text right now. */
export function talkPath(bridgeOnline: boolean): "recognition" | "record" | "dictation" {
  if (RecognitionCtor() && !recognitionRefused) return "recognition";
  return bridgeOnline ? "record" : "dictation";
}

/** What the page offers for speech recognition, for the Diagnostics card. */
export function recognitionInfo() {
  const g = globalThis as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return { name: g.SpeechRecognition ? "SpeechRecognition" : g.webkitSpeechRecognition ? "webkitSpeechRecognition" : null, refused: recognitionRefused };
}

/** Logs every event a recognition sends, so the card shows how far it got. */
function trace(r: Recognition, area: string) {
  r.onstart = () => diag.log(area, "recognition started");
  r.onaudiostart = () => diag.log(area, "audio capture started", "good");
  r.onsoundstart = () => diag.log(area, "sound heard");
  r.onspeechstart = () => diag.log(area, "speech heard", "good");
  r.onspeechend = () => diag.log(area, "speech ended");
  r.onnomatch = () => diag.log(area, "no match for what was said", "warn");
}

/** Listens once: the browser's speech recognition where there is one, else a WAV sent to the bridge's speech to text. */
export function listen(h: ListenHandlers): { stop(): void } {
  let stopped = false;
  let meter: { stop(): void } | null = null;
  const Ctor = RecognitionCtor();

  if (Ctor && !recognitionRefused) {
    diag.log("voice", `listening with ${recognitionInfo().name} (${navigator.language || "en-US"})`);
    const r = new Ctor();
    trace(r, "voice");
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    let finalText = "";
    let ended = false;
    let failure: string | undefined;
    let refused = false;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interim += res[0].transcript;
      }
      h.onInterim((finalText + interim).trim());
      diag.log("voice", `heard: "${(finalText + interim).trim().slice(0, 80)}"${interim ? " (so far)" : ""}`);
    };
    // Ends this listen once, however it ends. Buzz's WebKit sends an error and then never sends "end", so nothing here
    // waits on "end" alone: an error, a stop, or a start that never comes each finish it too.
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = (why: string) => {
      if (ended) return;
      ended = true;
      timers.forEach(clearTimeout);
      meter?.stop();
      try { r.abort(); } catch { /* already over */ }
      diag.log("voice", `recognition finished (${why})${finalText.trim() ? ` with "${finalText.trim().slice(0, 80)}"` : " with no words"}${refused ? "; refused, so it won't be tried again" : ""}`, finalText.trim() ? "good" : "warn");
      if (finalText.trim()) h.onFinal(finalText.trim());
      h.onEnd(failure, refused);
    };
    r.onerror = (e) => {
      diag.log("voice", `recognition error: ${e.error}${e.message ? ` (${e.message})` : ""}`, e.error === "no-speech" || e.error === "aborted" ? "warn" : "error");
      if (e.error === "service-not-allowed" || e.error === "not-allowed") recognitionRefused = refused = true;
      else if (e.error !== "no-speech" && e.error !== "aborted") failure = `Speech input stopped (${e.error}).`;
      // Give a normal "end" a moment to arrive, then finish without it.
      timers.push(setTimeout(() => finish(`error ${e.error}`), 300));
    };
    r.onend = () => finish("ended");
    let started = false;
    const onStart = r.onstart;
    r.onstart = () => { started = true; onStart?.(); };
    const onAudio = r.onaudiostart;
    r.onaudiostart = () => { started = true; onAudio?.(); };
    meter = levelMeter(h.onLevel);
    try {
      r.start();
    } catch (e) {
      diag.log("voice", `recognition couldn't start: ${describeError(e)}`, "error");
      recognitionRefused = refused = true;
      finish("couldn't start");
    }
    // A recognition that never reports starting won't work here: use the next way instead.
    timers.push(setTimeout(() => {
      if (started || ended) return;
      diag.log("voice", "recognition didn't start within 4 seconds", "error");
      recognitionRefused = refused = true;
      finish("no start");
    }, 4000));
    timers.push(setTimeout(() => finish("time limit"), 30000));
    return {
      stop: () => {
        if (stopped) return;
        stopped = true;
        try { r.stop(); } catch { /* already over */ }
        timers.push(setTimeout(() => finish("stopped"), 1200));
      },
    };
  }

  // No speech recognition (WebKit apps): record 16 kHz WAV until a pause, then ask the bridge.
  diag.log("voice", "recording for the bridge's speech to text");
  let ctx: AudioContext | null = null;
  let stream: MediaStream | null = null;
  const chunks: Float32Array[] = [];
  let silentFor = 0;
  let heard = false;
  const finish = async () => {
    if (stopped) return;
    stopped = true;
    stream?.getTracks().forEach((t) => t.stop());
    const rate = ctx?.sampleRate ?? 48000;
    void ctx?.close();
    if (!heard) {
      diag.log("voice", "recording ended without hearing speech", "warn");
      return h.onEnd();
    }
    h.onInterim("…");
    try {
      const wav = encodeWav(chunks, rate, 16000);
      const r = await fetch(`${BRIDGE}/transcribe?lang=${encodeURIComponent(navigator.language || "en-US")}`, { method: "POST", body: wav, headers: { "content-type": "audio/wav" } });
      const j = (await r.json()) as { text?: string; error?: string };
      diag.log("voice", `bridge transcribed (${r.status}): ${j.text ? `"${j.text.slice(0, 80)}"` : j.error ?? "no text"}`, j.text ? "good" : "error");
      if (j.text) h.onFinal(j.text);
      h.onEnd(j.error);
    } catch (e) {
      diag.log("voice", `bridge speech to text failed: ${describeError(e)}`, "error");
      h.onEnd("Voice needs the local bridge on this device. You can type instead.");
    }
  };
  if (!navigator.mediaDevices?.getUserMedia) diag.log("voice", "this page has no microphone API (getUserMedia)", "error");
  navigator.mediaDevices?.getUserMedia({ audio: true }).then((s) => {
    diag.log("voice", `microphone open: ${s.getAudioTracks()[0]?.label || "unnamed"}`, "good");
    if (stopped) return s.getTracks().forEach((t) => t.stop());
    stream = s;
    ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(s);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    proc.onaudioprocess = (e) => {
      const data = e.inputBuffer.getChannelData(0);
      chunks.push(new Float32Array(data));
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const level = Math.min(1, Math.sqrt(sum / data.length) * 6);
      h.onLevel(level);
      if (level > 0.12) { heard = true; silentFor = 0; } else silentFor += data.length / (ctx?.sampleRate ?? 48000);
      if ((heard && silentFor > 1.3) || chunks.length * 4096 > (ctx?.sampleRate ?? 48000) * 25) void finish();
    };
    src.connect(proc);
    proc.connect(ctx.destination);
  }).catch((e) => {
    diag.log("voice", `microphone refused: ${describeError(e)}`, "error");
    h.onEnd("The microphone isn't available. You can type instead.");
  });
  return { stop: () => void finish() };
}

function levelMeter(onLevel: (n: number) => void): { stop(): void } {
  let raf = 0;
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let done = false;
  navigator.mediaDevices?.getUserMedia({ audio: true }).then((s) => {
    if (done) return s.getTracks().forEach((t) => t.stop());
    stream = s;
    ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(s).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const tick = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6));
      raf = requestAnimationFrame(tick);
    };
    tick();
  }).catch((e) => diag.log("voice", `level meter: microphone refused: ${describeError(e)}`, "warn"));
  return {
    stop() {
      done = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      onLevel(0);
    },
  };
}

function encodeWav(chunks: Float32Array[], from: number, to: number) {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const ratio = from / to;
  const length = Math.floor(total / ratio);
  const buffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(buffer);
  const write = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  write(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, to, true);
  view.setUint32(28, to * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, length * 2, true);
  const flat = new Float32Array(total);
  let off = 0;
  for (const c of chunks) { flat.set(c, off); off += c.length; }
  for (let i = 0; i < length; i++) {
    const v = Math.max(-1, Math.min(1, flat[Math.floor(i * ratio)]));
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export const canListen = () => !!RecognitionCtor() || !!navigator.mediaDevices?.getUserMedia;
export const canSpeak = () => typeof speechSynthesis !== "undefined";

/** Speaks replies one after another, each crew member in their own voice. */
export function createSpeaker(onSpeaking: (agent: string | null) => void) {
  const queue: { agent: string; text: string; rate: number }[] = [];
  let busy = false;
  const next = () => {
    const item = queue.shift();
    if (!item) { busy = false; onSpeaking(null); return; }
    busy = true;
    const u = new SpeechSynthesisUtterance(item.text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""));
    const a = agentById(item.agent);
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith((navigator.language || "en").slice(0, 2)));
    const voice = a?.voice.prefer.map((n) => voices.find((v) => v.name.includes(n))).find(Boolean) ?? voices[0];
    if (voice) u.voice = voice;
    u.pitch = a?.voice.pitch ?? 1;
    u.rate = (a?.voice.rate ?? 1) * item.rate;
    u.onstart = () => onSpeaking(item.agent);
    u.onend = () => next();
    u.onerror = (e) => {
      diag.log("speech", `speaking failed: ${(e as SpeechSynthesisErrorEvent).error ?? "unknown"}`, "error");
      next();
    };
    speechSynthesis.speak(u);
  };
  return {
    say(agent: string, text: string, rate = 1) {
      if (!canSpeak()) return;
      queue.push({ agent, text, rate });
      if (!busy) next();
    },
    stop() {
      queue.length = 0;
      if (canSpeak()) speechSynthesis.cancel();
      busy = false;
      onSpeaking(null);
    },
    get busy() {
      return busy || queue.length > 0;
    },
  };
}

// ---------- tests for the Diagnostics card ----------

/** Opens the microphone for a few seconds and reports the loudest level it heard. */
export async function testMicrophone(onLevel: (n: number) => void, seconds = 4): Promise<string> {
  if (!navigator.mediaDevices?.getUserMedia) {
    diag.log("test", "microphone: this page has no getUserMedia", "error");
    return "No microphone API here";
  }
  diag.log("test", "microphone: asking for it…");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    diag.log("test", `microphone refused: ${describeError(e)}`, "error");
    return `Refused: ${describeError(e)}`;
  }
  const track = stream.getAudioTracks()[0];
  diag.log("test", `microphone open: ${track?.label || "unnamed"} (${track?.readyState ?? "?"}, muted ${track?.muted ?? "?"})`, "good");
  const ctx = new AudioContext();
  if (ctx.state !== "running") await ctx.resume().catch(() => {});
  diag.log("test", `audio context ${ctx.state}, ${ctx.sampleRate} Hz`);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Uint8Array(an.fftSize);
  let peak = 0;
  await new Promise<void>((done) => {
    const end = performance.now() + seconds * 1000;
    const tick = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / buf.length) * 6);
      peak = Math.max(peak, level);
      onLevel(level);
      if (performance.now() < end) requestAnimationFrame(tick);
      else done();
    };
    tick();
  });
  stream.getTracks().forEach((t) => t.stop());
  void ctx.close();
  onLevel(0);
  const pct = Math.round(peak * 100);
  diag.log("test", `microphone loudest level ${pct}%`, pct > 8 ? "good" : "warn");
  return pct > 8 ? `Working: loudest level ${pct}%` : `Open, but quiet: loudest level ${pct}% (try speaking)`;
}

/** Runs the speech recognition on its own, logging every event, without the talk button's fallbacks. */
export function testRecognition(): Promise<string> {
  const Ctor = RecognitionCtor();
  if (!Ctor) {
    diag.log("test", "recognition: this page has none", "error");
    return Promise.resolve("No speech recognition here");
  }
  return new Promise((resolve) => {
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    trace(r, "test");
    let said = "";
    let error = "";
    r.onresult = (e) => {
      said = Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript).join("").trim();
      diag.log("test", `recognition heard: "${said.slice(0, 80)}"`, "good");
    };
    let done = false;
    const end = (why: string) => {
      if (done) return;
      done = true;
      clearTimeout(t);
      diag.log("test", `recognition finished (${why})`);
      resolve(said ? `Heard: "${said}"` : error ? `Error: ${error}` : "Ended without hearing words");
    };
    r.onerror = (e) => {
      error = e.error;
      diag.log("test", `recognition error: ${e.error}${e.message ? ` (${e.message})` : ""}`, "error");
      setTimeout(() => end(`error ${e.error}; no end event`), 300); // Buzz's WebKit never sends end after an error
    };
    r.onend = () => end("ended");
    const t = setTimeout(() => { try { r.stop(); } catch { /* over */ } setTimeout(() => end("time limit"), 1200); }, 8000);
    try {
      diag.log("test", `recognition: starting ${recognitionInfo().name}, say something…`);
      r.start();
    } catch (e) {
      clearTimeout(t);
      diag.log("test", `recognition couldn't start: ${describeError(e)}`, "error");
      resolve(`Couldn't start: ${describeError(e)}`);
    }
  });
}

/** Says a short sentence with the system voice. */
export function testSpeaking(): Promise<string> {
  if (!canSpeak()) {
    diag.log("test", "speaking: no speechSynthesis here", "error");
    return Promise.resolve("No speech output here");
  }
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance("Hello! This is WorldSeasons testing its voice.");
    const voices = speechSynthesis.getVoices();
    diag.log("test", `speaking: ${voices.length} voices; default ${voices.find((v) => v.default)?.name ?? voices[0]?.name ?? "none"}`);
    u.onstart = () => diag.log("test", "speaking started", "good");
    u.onend = () => { diag.log("test", "speaking finished", "good"); resolve("Spoke the test sentence"); };
    u.onerror = (e) => { diag.log("test", `speaking error: ${e.error}`, "error"); resolve(`Error: ${e.error}`); };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setTimeout(() => resolve("No answer from the voice after 8 seconds"), 8000);
  });
}

// ---------- sounds ----------

let chimeCtx: AudioContext | null = null;

/** A short soft chime: rising when the talk button starts listening, falling when it stops. Made with Web Audio, so it
 * needs no sound file. */
export function chime(kind: "start" | "stop") {
  try {
    chimeCtx ??= new AudioContext();
    const ctx = chimeCtx;
    if (ctx.state !== "running") void ctx.resume();
    const notes = kind === "start" ? [660, 990] : [880, 587];
    const t0 = ctx.currentTime + 0.01;
    notes.forEach((freq, i) => {
      const at = t0 + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.3);
    });
    diag.log("sound", `${kind} chime (audio ${ctx.state})`);
  } catch (e) {
    diag.log("sound", `chime couldn't play: ${describeError(e)}`, "warn");
  }
}
