import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type TouchEvent,
} from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Expand,
  Grid2X2,
  List,
  MessageSquareText,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Presentation,
  X,
} from "lucide-react";
import logo from "@/assets/ss-logo-oficial.png";
import { slides } from "./slides";

const NOTES_KEY = "ss-commercial-deck-notes";

function ScaledSlide({ children, className = "" }: { children: ReactNode; className?: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const update = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setScale(Math.min(width / 1920, height / 1080));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={viewport} className={`scaled-slide-viewport ${className}`}>
      <div className="slide-scale-center" style={{ "--slide-scale": scale } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

function PrintDeck() {
  useEffect(() => {
    const timer = window.setTimeout(() => window.print(), 700);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="print-document" aria-label="Apresentação comercial para impressão">
      {slides.map(({ id, Component }) => <div className="print-slide" key={id}><Component /></div>)}
    </main>
  );
}

export function CommercialDeck() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/apresentacao" });
  const index = Math.min(slides.length - 1, Math.max(0, search.slide - 1));
  const slide = slides[index]!;
  const [grid, setGrid] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [notesOpen, setNotesOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [presenter, setPresenter] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [notesReady, setNotesReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const touchStart = useRef<number | null>(null);

  const goTo = useCallback((next: number) => {
    const safe = Math.min(slides.length - 1, Math.max(0, next));
    void navigate({ to: "/apresentacao", search: { slide: safe + 1, print: false }, replace: true });
  }, [navigate]);

  const previous = useCallback(() => goTo(index - 1), [goTo, index]);
  const next = useCallback(() => goTo(index + 1), [goTo, index]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NOTES_KEY);
      if (saved) setNotes(JSON.parse(saved) as Record<string, string>);
    } catch { /* Notas locais indisponíveis: a apresentação continua funcionando. */ }
    setNotesReady(true);
  }, []);

  useEffect(() => {
    if (!notesReady) return;
    try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch { /* Sem persistência local. */ }
  }, [notes, notesReady]);

  useEffect(() => {
    document.title = `${index + 1}/${slides.length} — ${slide.title} | SS Telemática`;
    return () => { document.title = "Apresentação comercial | SS Telemática"; };
  }, [index, slide.title]);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel("ss-commercial-deck");
    channel.onmessage = (event: MessageEvent<{ slide?: number }>) => {
      if (typeof event.data.slide === "number") goTo(event.data.slide);
    };
    return () => channel.close();
  }, [goTo]);

  useEffect(() => {
    if (!presenter || !("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel("ss-commercial-deck");
    channel.postMessage({ slide: index });
    return () => channel.close();
  }, [index, presenter]);

  useEffect(() => {
    if (!presenter) return;
    setElapsed(0);
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [presenter]);

  const openPresentation = useCallback(() => {
    setGrid(false);
    setPresent(true);
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    const onFullscreen = () => { if (!document.fullscreenElement) setPresent(false); };
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, [contenteditable=true]")) return;
      if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") { event.preventDefault(); next(); }
      if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); previous(); }
      if (event.key === "Home") goTo(0);
      if (event.key === "End") goTo(slides.length - 1);
      if (event.key.toLowerCase() === "g" && !present && !presenter) setGrid(value => !value);
      if (event.key.toLowerCase() === "n" && !present && !presenter) setNotesOpen(value => !value);
      if (event.key === "F5") { event.preventDefault(); openPresentation(); }
      if (event.key === "Escape") {
        setGrid(false);
        setPresenter(false);
        if (present && !document.fullscreenElement) setPresent(false);
        if (document.fullscreenElement) void document.exitFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, next, openPresentation, present, presenter, previous]);

  const closePresentation = () => {
    setPresent(false);
    if (document.fullscreenElement) void document.exitFullscreen();
  };

  const onTouchStart = (event: TouchEvent) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; };
  const onTouchEnd = (event: TouchEvent) => {
    if (touchStart.current === null) return;
    const distance = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
    if (Math.abs(distance) > 55) distance < 0 ? next() : previous();
    touchStart.current = null;
  };

  if (search.print) return <PrintDeck />;

  const CurrentSlide = slide.Component;
  const NextSlide = slides[Math.min(index + 1, slides.length - 1)]!.Component;
  const timer = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div className="deck-app">
      <header className="deck-toolbar">
        <div className="deck-toolbar-brand"><img src={logo} alt="SS Telemática" /><span>Apresentação comercial</span></div>
        <div className="deck-toolbar-center slide-chrome"><b>{String(index + 1).padStart(2, "0")}</b><span>/ {String(slides.length).padStart(2, "0")}</span><em>{slide.section}</em></div>
        <div className="deck-actions">
          <button className={grid ? "active" : ""} onClick={() => setGrid(value => !value)} title="Visão geral (G)"><Grid2X2 /><span>Visão geral</span></button>
          <button className={notesOpen ? "active" : ""} onClick={() => setNotesOpen(value => !value)} title="Notas (N)"><MessageSquareText /><span>Notas</span></button>
          <button onClick={() => setPresenter(true)} title="Modo apresentador"><MonitorPlay /><span>Apresentador</span></button>
          <button className="deck-primary-action" onClick={openPresentation} title="Apresentar (F5)"><Play /><span>Apresentar</span></button>
          <button onClick={() => void navigate({ to: "/apresentacao", search: { slide: index + 1, print: true } })} title="Exportar PDF"><Download /><span>PDF</span></button>
        </div>
      </header>

      <div className={`deck-workspace ${sidebar ? "" : "sidebar-closed"}`}>
        <aside className="deck-sidebar" aria-label="Slides da apresentação">
          <div className="deck-sidebar-heading"><List /><span>SLIDES</span><button onClick={() => setSidebar(false)} aria-label="Recolher slides"><PanelLeftClose /></button></div>
          <div className="deck-thumbnails">
            {slides.map((item, itemIndex) => {
              const Thumb = item.Component;
              return <button className={`deck-thumbnail ${itemIndex === index ? "selected" : ""}`} key={item.id} onClick={() => { goTo(itemIndex); setGrid(false); }} aria-label={`Abrir slide ${itemIndex + 1}: ${item.title}`}>
                <span className="deck-thumbnail-number">{itemIndex + 1}</span>
                <ScaledSlide className="deck-thumbnail-canvas"><Thumb /></ScaledSlide>
                <span className="deck-thumbnail-title">{item.title}</span>
              </button>;
            })}
          </div>
        </aside>
        {!sidebar && <button className="deck-open-sidebar" onClick={() => setSidebar(true)} aria-label="Mostrar slides"><PanelLeftOpen /></button>}

        <main className="deck-main">
          {grid ? (
            <section className="deck-grid" aria-label="Visão geral dos slides">
              <div className="deck-grid-heading"><div><span className="deck-eyebrow">VISÃO GERAL</span><h1>{slides.length} slides para contar a história da SS</h1></div><button onClick={() => setGrid(false)}><X /> Fechar</button></div>
              <div className="deck-grid-items">
                {slides.map((item, itemIndex) => {
                  const GridSlide = item.Component;
                  return <button className="deck-grid-item" key={item.id} onClick={() => { goTo(itemIndex); setGrid(false); }}><ScaledSlide className="deck-grid-canvas"><GridSlide /></ScaledSlide><div><b>{String(itemIndex + 1).padStart(2, "0")} · {item.section}</b><span>{item.title}</span></div></button>;
                })}
              </div>
            </section>
          ) : (
            <section className="deck-canvas" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-label={`Slide ${index + 1}: ${slide.title}`}>
              <ScaledSlide className="deck-main-canvas"><CurrentSlide /></ScaledSlide>
              <div className="deck-nav-pill">
                <button onClick={previous} disabled={index === 0} aria-label="Slide anterior"><ChevronLeft /></button>
                <span>{index + 1} / {slides.length}</span>
                <button onClick={next} disabled={index === slides.length - 1} aria-label="Próximo slide"><ChevronRight /></button>
              </div>
            </section>
          )}
          {notesOpen && !grid && <section className="deck-notes"><div><MessageSquareText /><span>Notas do apresentador</span><small>Salvas neste navegador</small></div><textarea value={notes[slide.id] ?? slide.notes} onChange={event => setNotes(current => ({ ...current, [slide.id]: event.target.value }))} aria-label={`Notas do slide ${index + 1}`} /></section>}
        </main>
      </div>

      {present && <div className="deck-present" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <ScaledSlide className="deck-present-canvas"><CurrentSlide /></ScaledSlide>
        <button className="deck-present-close" onClick={closePresentation} aria-label="Sair da apresentação"><X /></button>
        <div className="deck-present-nav"><button onClick={previous} disabled={index === 0}><ArrowLeft /></button><span>{index + 1} / {slides.length}</span><button onClick={next} disabled={index === slides.length - 1}><ArrowRight /></button></div>
      </div>}

      {presenter && <div className="deck-presenter">
        <header><div><Presentation /><span>Modo apresentador</span></div><div className="presenter-timer"><Clock3 />{timer}</div><button onClick={() => setPresenter(false)}><X /> Fechar</button></header>
        <div className="presenter-body">
          <section className="presenter-current" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}><span className="deck-eyebrow">SLIDE ATUAL · {index + 1}/{slides.length}</span><ScaledSlide><CurrentSlide /></ScaledSlide><div className="presenter-controls"><button onClick={previous} disabled={index === 0}><ArrowLeft /> Anterior</button><button onClick={openPresentation}><Expand /> Tela cheia</button><button onClick={next} disabled={index === slides.length - 1}>Próximo <ArrowRight /></button></div></section>
          <aside className="presenter-side"><section><span className="deck-eyebrow">A SEGUIR</span><ScaledSlide className="presenter-next"><NextSlide /></ScaledSlide><p>{slides[Math.min(index + 1, slides.length - 1)]!.title}</p></section><section className="presenter-notes"><span className="deck-eyebrow">NOTAS</span><p>{notes[slide.id] ?? slide.notes}</p></section></aside>
        </div>
      </div>}
    </div>
  );
}
