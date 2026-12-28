import { useId, useState } from "react";
import { gameInfo, isKnownGame, resolveBoss, searchBosses } from "@kulliyat/core";
import { useT } from "@kulliyat/ui";

const LIMIT = 6;

/** Yazılana göre seçenekler. Enter'ın ekleyeceği `best` seçenektir; -1 ise hangisi olduğu belli değildir. */
function optionsFor(typed, game, prefer) {
  if (typed.length < 2) return { options: [], best: -1 };
  const inGame = searchBosses(typed, { game: game.id, limit: LIMIT });
  const list = inGame.length ? inGame : searchBosses(typed, { prefer, limit: LIMIT });
  // Eklenen oyunda yazılan ad başka bir oyunun bossuna benzese de o oyuna eklenir.
  const match = inGame.length ? resolveBoss(typed, game.id) : isKnownGame(game.id) ? resolveBoss(typed, undefined, { prefer }) : null;
  const same = (boss) => boss.name === match.name && boss.game === match.game;
  const bosses = match ? [match, ...list.filter((boss) => !same(boss))].slice(0, LIMIT) : list;
  const options = [...bosses, { name: typed, game: game.id, custom: true }];
  return { options, best: match ? 0 : bosses.length && isKnownGame(game.id) ? -1 : options.length - 1 };
}

export default function BossForm({ game, prefer, onAdd }) {
  const t = useT();
  const [name, setName] = useState("");
  const [picked, setPicked] = useState(null);
  const [open, setOpen] = useState(false);
  const [unsure, setUnsure] = useState(false);
  const listId = useId();

  const typed = name.trim();
  const { options, best } = optionsFor(typed, game, prefer);
  const current = picked ?? best;
  const shown = open && options.length > 0;

  const add = (option) => {
    if (!option) {
      setOpen(true);
      return setUnsure(Boolean(typed));
    }
    if (!onAdd(option)) return;
    setName("");
    setPicked(null);
    setOpen(false);
    setUnsure(false);
  };
  const navigate = (event) => {
    if (event.key === "Escape") setOpen(false);
    if (!options.length || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    setOpen(true);
    const step = event.key === "ArrowDown" ? 1 : -1;
    setPicked(current < 0 ? (step > 0 ? 0 : options.length - 1) : (current + step + options.length) % options.length);
  };

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); add(options[current]); }}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      className="relative z-20 flex gap-2 md:ml-auto md:w-[460px]"
    >
      <div className="relative min-w-0 flex-1">
        <input
          type="text" role="combobox" aria-label={t("Boss adı")} aria-expanded={shown} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={shown && current >= 0 ? `${listId}-${current}` : undefined}
          placeholder={t("Boss adını yaz")} autoComplete="off" maxLength={120} value={name}
          onChange={(event) => { setName(event.target.value); setPicked(null); setOpen(true); setUnsure(false); }}
          onFocus={() => setOpen(true)}
          onKeyDown={navigate}
          className="field md:h-11"
        />
        {shown && (
          <ul id={listId} role="listbox" aria-label={t("Boss önerileri")} className="absolute inset-x-0 top-full mt-1.5 overflow-hidden rounded-xl border border-line bg-panel p-1.5 shadow-2xl">
            {options.map((option, index) => (
              <li
                key={option.custom ? "custom" : `${option.game}-${option.name}`} id={`${listId}-${index}`} role="option" aria-selected={index === current}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => add(option)}
                onPointerMove={() => setPicked(index)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 ${index === current ? "bg-line" : ""}`}
              >
                {option.custom ? <span className="text-muted">{t("“{name}” adıyla ekle", { name: option.name })}</span> : <span lang="en" className="font-medium">{option.name}</span>}
                {!option.custom && option.game !== game.id && <span lang="en" className="shrink-0 text-[15px] text-muted">{gameInfo(option.game).title}</span>}
              </li>
            ))}
          </ul>
        )}
        {unsure && <p role="alert" className="mt-2 text-[15px] text-accent">{t("Birkaç boss uyuyor, listeden birini seç.")}</p>}
      </div>
      <button type="submit" disabled={!typed} className="button-raised h-13 px-5 md:min-h-11 md:h-11">{t("Boss ekle")}</button>
    </form>
  );
}
