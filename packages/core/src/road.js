import { bossId } from "./catalog.js";
import { t } from "./language.js";
import { splitName } from "./text.js";

/** Boss dışındaki ölümlerin sayacı: düşmeler, sıradan düşmanlar, tuzaklar. Her oyunda bir tanedir ve boss gibi saklanır. */
export const ROAD = "Yolda";
export const roadId = (game) => bossId(game, ROAD);
export const isRoad = (boss) => boss?.name === ROAD;

/** Ekranda görünecek ad ve unvan. Boss adları olduğu gibi yazılır, "Yolda" çevrilir. */
export const titleOf = (boss) => (isRoad(boss) ? { title: t("Yolda"), epithet: "" } : splitName(boss.name));
