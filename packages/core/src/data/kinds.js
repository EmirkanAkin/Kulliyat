// Bossların türü: hikâyeyi bitirirken karşına çıkanlar "main", atlanabilenler "side", ek paketle gelenler "dlc".
// `main` yazılıysa oyunun geri kalanı yan sayılır, `side` yazılıysa geri kalanı ana. Emin olunmayan oyun buraya yazılmaz,
// bütün bossları ana sayılır.
export const KINDS = {
  "elden-ring": {
    main: [
      "Margit, the Fell Omen", "Godrick the Grafted", "Red Wolf of Radagon", "Rennala, Queen of the Full Moon",
      "Morgott, the Omen King", "Fire Giant", "Godskin Duo", "Maliketh, the Black Blade", "Sir Gideon Ofnir, the All-Knowing",
      "Godfrey, First Elden Lord", "Hoarah Loux, Warrior", "Radagon of the Golden Order", "Elden Beast",
    ],
    dlc: [
      "Divine Beast Dancing Lion", "Rellana, Twin Moon Knight", "Messmer the Impaler", "Commander Gaius",
      "Romina, Saint of the Bud", "Scadutree Avatar", "Midra, Lord of Frenzied Flame", "Bayle the Dread", "Putrescent Knight",
      "Metyr, Mother of Fingers", "Promised Consort Radahn", "Needle Knight Leda", "Count Ymir, Mother of Fingers",
      "Jori, Elder Inquisitor", "Golden Hippopotamus",
    ],
  },
  "elden-ring-nightreign": { dlc: ["Weapon-Bequeathed Harmonia", "Traitorous Straghess", "Dreglord"] },
  sekiro: {
    main: [
      "Gyoubu Masataka Oniwa", "Genichiro Ashina", "Folding Screen Monkeys", "Guardian Ape", "Corrupted Monk (Illusion)",
      "Corrupted Monk", "Armored Warrior", "Divine Dragon", "Owl", "Genichiro, Way of Tomoe", "Isshin, the Sword Saint",
    ],
  },
  bloodborne: {
    main: [
      "Father Gascoigne", "Vicar Amelia", "Shadow of Yharnam", "Rom, the Vacuous Spider", "The One Reborn",
      "Micolash, Host of the Nightmare", "Mergo's Wet Nurse", "Gehrman, the First Hunter",
    ],
    dlc: ["Ludwig, the Accursed", "Living Failures", "Lady Maria of the Astral Clocktower", "Laurence, the First Vicar", "Orphan of Kos"],
  },
  "dark-souls": {
    side: ["Moonlight Butterfly", "Stray Demon", "Crossbreed Priscilla", "Dark Sun Gwyndolin"],
    dlc: ["Artorias the Abysswalker", "Manus, Father of the Abyss", "Sanctuary Guardian", "Black Dragon Kalameet"],
  },
  "dark-souls-ii": {
    side: [
      "Pursuer", "Flexile Sentry", "Ruin Sentinels", "Belfry Gargoyles", "Smelter Demon", "Royal Rat Authority",
      "Royal Rat Vanguard", "Executioner's Chariot", "Vendrick", "Ancient Dragon", "Darklurker", "Old Dragonslayer",
      "Dragonrider", "Aldia, Scholar of the First Sin",
    ],
    dlc: [
      "Fume Knight", "Sir Alonne", "Burnt Ivory King", "Lud & Zallen, the King's Pets", "Elana, the Squalid Queen",
      "Sinh, the Slumbering Dragon", "Nadalia, Bride of Ash", "Afflicted Graverobber", "Aava, the King's Pet", "Blue Smelter Demon",
    ],
  },
  "dark-souls-iii": {
    side: ["Curse-rotted Greatwood", "Old Demon King", "Oceiros, the Consumed King", "Champion Gundyr", "Ancient Wyvern", "Nameless King"],
    dlc: ["Sister Friede", "Champion's Gravetender", "Demon Prince", "Halflight, Spear of the Church", "Slave Knight Gael", "Darkeater Midir"],
  },
  "demons-souls": { side: ["Vanguard"] },
  "lies-of-p": {
    side: ["Nameless Puppet", "Rookie Explorer Hugo", "White Lady Lorenzini Isabelle", "Elder of the Covenant"],
    dlc: [
      "Tyrannical Predator", "Markiona, Puppeteer of Death", "Veronique, Leader of the Sweepers", "Two-faced Overseer",
      "Premetamorphic Green Hunter", "Anguished Guardian of the Ruins", "Lumacchio, Leader of the Bastards",
      "Arlecchino, the Blood Artist",
    ],
  },
  "black-myth-wukong": {
    side: [
      "Elder Jinchi", "Shigandang", "Giant Shigandang", "Fuban", "The Duskveil", "The Scorpionlord", "Bishui Golden-Eyed Beast",
      "Red Loong", "Black Loong", "Cyan Loong", "Yellow Loong", "Erlang, the Sacred Divinity", "The Four Heavenly Kings",
    ],
  },
  "hollow-knight": {
    main: [
      "False Knight", "Hornet Protector", "Mantis Lords", "Soul Master", "Broken Vessel", "Watcher Knight", "Uumuu", "Hollow Knight",
    ],
    dlc: [
      "Grimm", "Nightmare King Grimm", "White Defender", "Grey Prince Zote", "Hive Knight", "Brothers Oro & Mato",
      "Paintmaster Sheo", "Great Nailsage Sly", "Winged Nosk", "Sisters of Battle", "Pure Vessel", "Absolute Radiance",
    ],
  },
  silksong: {
    main: [
      "Moss Mother", "Bell Beast", "Lace", "Fourth Chorus", "Sister Splinter", "Widow", "Last Judge", "Cogwork Dancers",
      "Grand Mother Silk", "Groal the Great", "Seth", "Nyleth", "Clover Dancers", "Karmelita", "Crust King Khann", "Lost Lace",
    ],
  },
  "lords-of-the-fallen": {
    main: [
      "Pieta, She of Blessed Renewal", "The Congregator of Flesh", "The Hushed Saint", "Spurned Progeny",
      "Harrower Dervla, the Pledged Knight", "Tancred, Master of Castigations", "Reinhold the Immured",
      "Judge Cleric, the Radiant Sentinel", "The Lightreaper", "The Sundered Monarch", "Adyr",
    ],
  },
  "expedition-33": { side: ["Clea", "Golgra", "Sprong", "Serpenphare", "Simon"] },
  "god-of-war": { side: ["Gunnr", "Geirdriful", "Eir", "Kara", "Rota", "Olrun", "Göndul", "Hildr", "Sigrun"] },
  "god-of-war-ragnarok": {
    side: [
      "Vali The Oath Guard", "Gná", "King Hrólf Kraki", "Fraekni the Zealous", "Bödvar the Fierce", "Beigaðr the Feared",
      "Harðrefill the Callous", "Haklangr the Bearded", "Skjóthendi the Unerring", "Hvítserkr the Bold",
      "Starólfr the Troublesome", "Svipdagr the Cold", "Hjalti the Stolid", "Sisters of Illska",
    ],
  },
  blasphemous: {
    side: [
      "Amanecida of the Bejeweled Arrow", "Amanecida of the Chiselled Steel", "Amanecida of the Golden Blades",
      "Amanecida of the Molten Thorn", "Laudes, the First of the Amanecidas", "Isidora, Voice of the Dead", "Sierpes",
    ],
  },
  "blasphemous-2": { dlc: ["Brother Asterion", "Sor Cautiva del Silencio"] },
  "another-crabs-treasure": {
    side: [
      "Royal Shellsplitter", "Curdled Carbonara Connoisseur", "Extremely Rude Snail", "Grovekeeper Topoda",
      "Scuttling Sludge Steamroller", "Pagurus, The Ravenous",
    ],
  },
  "dead-cells": {
    side: ["The Giant", "The Collector"],
    dlc: ["Mama Tick", "The Scarecrow", "The Servants", "The Queen", "Death", "Dracula"],
  },
  cuphead: { dlc: ["Glumstone The Giant", "Moonshine Mob", "The Howling Aces", "Mortimer Freeze", "Esther Winchester", "Chef Saltbaker"] },
  "jedi-fallen-order": { side: ["Oggdo Bogdo", "AT-ST"] },
};
