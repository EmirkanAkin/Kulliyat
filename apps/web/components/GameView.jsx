import { needsRecovery, ownGames } from "@kulliyat/core";
import { BossList, EmptyGame, Fight, GameRail, Notice, useT } from "@kulliyat/ui";

/** Boss ekranı: savaşılan boss, altında liste. Parçaları masaüstüyle ortaktır; dar ekranda oyunlar üstte yan yana durur. */
export default function GameView({ state, view, actions, onSelect, onAddGame, onAddBoss, onRemoveGame, onRecovery }) {
  const t = useT();
  const { library, canEdit, status } = state;
  const { game, boss, next, met, waiting } = view;
  const open = (id) => onSelect(game.id, id);
  const notice = (text, place) => needsRecovery(state) && (
    <Notice text={text} action={t("Kodu al")} onAction={onRecovery} onLater={actions.remindLater} className={place} />
  );
  return (
    <div className="relative mx-auto max-w-[1288px] px-[18px] pb-24 md:flex md:gap-9 md:px-6 md:pt-5 md:pb-6">
      <GameRail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} className="max-md:-mx-[18px] max-md:px-[11px] max-md:py-1 md:-ml-[5px]" />
      <main className="flex min-w-0 flex-1 flex-col">
        {notice(t("Listen kaybolmasın, kurtarma kodunu al."), "mt-2 md:hidden")}
        <div key={game.id} className="flex-1">
          {status === "error" ? (
            <div role="alert" className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-panel p-5">
              <p className="flex-1 basis-52">{state.error}</p>
              <button type="button" onClick={actions.retry} className="button-raised">{t("Şimdi dene")}</button>
            </div>
          ) : status === "loading" ? (
            <>
              <EmptyTitle game={game} />
              <p role="status" className="mt-4 text-muted">{t("Listen açılıyor…")}</p>
            </>
          ) : (
            <>
              <div className="max-md:pt-16">{boss ? <Fight boss={boss} next={next} game={game} canEdit={canEdit} actions={actions} onSelect={open} /> : <EmptyGame game={game} />}</div>
              <BossList game={game} met={met} waiting={waiting} selected={boss} canEdit={canEdit} actions={actions} prefer={ownGames(state)} onSelect={open} onAdd={onAddBoss} onRemoveGame={onRemoveGame} />
            </>
          )}
        </div>
        {/* Zemini kapalı: liste altından akarken uyarının kenarlarından sızmasın. */}
        <div className="sticky bottom-0 z-10 mt-3 -mb-6 bg-ground pt-3 pb-4 empty:hidden max-md:hidden">
          {notice(t("Listen yalnız bu tarayıcıda. Kaybolmasın diye kurtarma kodunu al."), "")}
        </div>
      </main>
    </div>
  );
}

const EmptyTitle = ({ game }) => <h1 className="title flex min-h-[250px] items-end text-5xl text-balance break-words md:min-h-[340px] md:text-[clamp(64px,7.5vw,104px)]">{game.title}</h1>;
