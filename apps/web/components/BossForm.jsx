import { useEffect, useId, useRef, useState } from "react";
import { GAMES, gameInfo, searchBosses, suggestGame } from "@kulliyat/core";
import Corners from "./Corners";
import { ChevronIcon } from "./icons";

const CUSTOM = "ozel";
const field = "h-[46px] w-full border bg-black/65 px-4 font-serif text-[13px] tracking-[0.12em] text-stone-200 uppercase placeholder:text-[#a09060]/80 transition-colors focus:border-[#d4af37] focus:outline-none";

export default function BossForm({ kindled, onAdd }) {
  const [name, setName] = useState("");
  const [chosenGame, setChosenGame] = useState(null);
  const [customGame, setCustomGame] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const [open, setOpen] = useState(null); // "boss" | "game" | null
  const root = useRef(null);
  const listId = useId();

  useEffect(() => {
    const close = (event) => !root.current?.contains(event.target) && setOpen(null);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const typed = name.trim();
  const suggestions = searchBosses(typed, { game: chosenGame && chosenGame !== CUSTOM ? chosenGame : undefined, limit: 7 });
  // Oyun seçilmediyse yazılandan bulunur; hiçbir bossa uymuyorsa oyunun adı sorulur.
  const game = chosenGame ?? suggestGame(typed) ?? (typed.length >= 5 && !suggestions.length ? CUSTOM : null);
  const ready = typed && game && (game !== CUSTOM || customGame.trim());
  const border = kindled ? "border-white/40 bg-white/10 hover:border-white/60" : "border-[#b89e6e]/40 hover:border-[#b89e6e]/70";
  const showSuggestions = open === "boss" && suggestions.length > 0 && !(suggestions.length === 1 && suggestions[0].name === name);

  const changeName = (value) => {
    setName(value);
    setHighlighted(-1);
    setOpen("boss");
  };
  const pick = (boss) => {
    setName(boss.name);
    setChosenGame(boss.game);
    setHighlighted(-1);
    setOpen(null);
  };
  const submit = (event) => {
    event.preventDefault();
    if (showSuggestions && highlighted >= 0) return pick(suggestions[highlighted]);
    if (!ready || !onAdd(typed, game === CUSTOM ? customGame.trim() : game)) return;
    setName("");
    setChosenGame(null);
    setCustomGame("");
    setOpen(null);
  };
  const navigate = (event) => {
    if (event.key === "Escape") setOpen(null);
    if (!showSuggestions || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    setHighlighted((current) => (current + step + suggestions.length + (current < 0 && step < 0 ? 1 : 0)) % suggestions.length);
  };

  return (
    <form ref={root} onSubmit={submit} className="relative w-full max-w-5xl border border-[#4a3f2d]/70 bg-[#d4af37]/[0.02] p-4 md:p-6">
      <Corners />
      <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-start">
        <div className="relative md:flex-1">
          <input
            type="text"
            role="combobox"
            aria-label="Boss adı"
            aria-expanded={showSuggestions}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={highlighted >= 0 ? `${listId}-${highlighted}` : undefined}
            placeholder="Boss adını gir"
            autoComplete="off"
            maxLength={120}
            value={name}
            onChange={(event) => changeName(event.target.value)}
            onFocus={() => setOpen("boss")}
            onKeyDown={navigate}
            lang={suggestions.length ? "en" : "tr"}
            className={`${field} ${border}`}
          />
          {showSuggestions && (
            <ul id={listId} role="listbox" aria-label="Boss önerileri" className="menu">
              {suggestions.map((boss, index) => (
                <li
                  key={`${boss.game}-${boss.name}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === highlighted}
                  onPointerDown={(event) => { event.preventDefault(); pick(boss); }}
                  onPointerMove={() => setHighlighted(index)}
                  className={`menu-item flex items-baseline justify-between gap-3 ${index === highlighted ? "menu-item-active" : ""}`}
                >
                  <span lang="en">{boss.name}</span>
                  <span lang="en" className="shrink-0 font-sans text-[10px] tracking-wider text-[#a09060]">{gameInfo(boss.game).title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative flex flex-col gap-2 md:w-60">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open === "game"}
            onClick={() => setOpen(open === "game" ? null : "game")}
            onKeyDown={(event) => event.key === "Escape" && setOpen(null)}
            className={`${field} ${border} flex cursor-pointer items-center justify-between gap-2`}
          >
            {game === CUSTOM ? "Diğer" : game ? <span lang="en" className="truncate">{gameInfo(game).title}</span> : <span className="text-[#a09060]/80">Oyun seç</span>}
            <ChevronIcon className={`shrink-0 text-[#a09060] transition-transform ${open === "game" ? "rotate-180" : ""}`} />
          </button>
          {open === "game" && (
            <ul role="listbox" aria-label="Oyun" className="menu top-[46px]">
              {[...GAMES, { id: CUSTOM, title: "Diğer" }].map((option) => (
                <li key={option.id} role="option" aria-selected={option.id === game}>
                  <button type="button" lang={option.id === CUSTOM ? "tr" : "en"} onClick={() => { setChosenGame(option.id); setOpen(null); }} className={`menu-item w-full text-left ${option.id === game ? "menu-item-active" : ""}`}>
                    {option.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {game === CUSTOM && (
            <input type="text" aria-label="Oyun adı" placeholder="Oyunun adı" maxLength={80} value={customGame} onChange={(event) => setCustomGame(event.target.value)} className={`${field} ${border}`} />
          )}
        </div>

        <button
          type="submit"
          disabled={!ready}
          className="min-h-[46px] cursor-pointer border border-[#8a7440] bg-[#241b0c] px-6 font-serif text-[13px] tracking-[0.2em] text-[#d8c684] uppercase transition-colors hover:bg-[#33270f] hover:text-[#f1e2ab] disabled:cursor-not-allowed disabled:border-[#4a3f2d] disabled:bg-[#0d0b08] disabled:text-[#8f8360] md:w-40"
        >
          Mühürle
        </button>
      </div>
      {typed.length >= 2 && !game && suggestions.length > 1 && (
        <p className="mt-3 text-[12px] text-[#b8a665]">Bu ada uyan birden çok boss var. Öneriden birini ya da oyunu seç.</p>
      )}
    </form>
  );
}
