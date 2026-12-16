// The two shoreline stories use the engine's compact ground-plan format.
// Each anchor places an actor or object and the actions available beside it.
import { heart, sky } from "../../stories.js";

const beach = [
  "wwwwwwwwwwwwwwwwwww",
  "wwwwwwwwwww~~wwwwww",
  "ww~~~~ww~~~~~~~~www",
  "w~~~~~~~~~~~~~~~www",
  "~~~_~~~~~~~~~~~~~~w",
  "________~~~~~____~~",
  "__________________~",
  "___________________",
  ",,_________________",
  ",,,______________,,",
  ",,,,____________,,,",
  ",,,,,,_________,,,,",
  "TT,,,,,,___,,,,,,TT",
];
const channel = [
  "wwwwwwwwwwwwwwwwwww",
  "wwwwww~~wwwwwwwwwww",
  "wwww~~~~~~~~~~~wwww",
  "www~~~~~~~~~~~~~www",
  "ww~~~~~~~~~~~~~~~~w",
  "ww~~~~~~~~~~~~~~~~w",
  "ww~~~~~~~~~~~~~~~~w",
  "www~~~~~~~~~~~~~~ww",
  "www~~~~~~~~~~~~~www",
  "wwww~~~~~~~~~~~wwww",
  "wwwww~~~~~~~~~wwwww",
  "wwwwww~~~~~~~wwwwww",
  "wwwwwwwwwwwwwwwwwww",
];
const court = [
  "TTT,,,,,,,,,,,,,TTT",
  ",,,,,,,,,,,,,,,,,,,",
  ",###..########..##,",
  ",#...............#,",
  ",#...............#,",
  ",#...............#,",
  ",.................,",
  ",.................,",
  ",#...............#,",
  ",#...............#,",
  ",#...............#,",
  ",#####.....#######,",
  ",,,,,,,,,,,,,,,,,,,",
];
const names = { shark: "Papa", sun: "Sun", fish: "The fish", elder: "The builder", crab: "Crab", turtle: "Turtle" };
const actors = new Set(["sun", "shark", "fish", "turtle", "crab", "elder", "gull"]);
function map(ground, anchors, decor = []) {
  const props = [],
    people = [],
    hotspots = {};
  function add(kind, x, y) {
    const at = [x, y];
    if (actors.has(kind)) people.push({ kind, id: kind, at, ...(kind === "gull" ? { perch: 2, wander: 2 } : {}) });
    else if (kind) props.push({ kind, at, block: ["palmtree","well","boulder","firepit","fire"].includes(kind) });
  }
  for (const [kind, x, y, actions] of anchors) {
    add(kind, x, y);
    const ids = actions.split(" ");
    hotspots[ids.length > 1 ? `spot-${ids[0]}` : ids[0]] = { at: [x, y], actions: ids, name: names[kind] };
  }
  for (const entry of decor) add(...entry);
  return { ground, props, people, hotspots, spawn: { start: [9, 9] } };
}
const palms = [
  ["palmtree", 2, 7],
  ["palmtree", 16, 6],
  ["reeds", 3, 9],
  ["gull", 13, 3],
];
const sand = (anchors, extra = []) => map(beach, anchors, [...palms, ...extra]);
const sea = (anchors, extra = []) => map(channel, anchors, extra);
const banks = [
  ["reeds", 2, 7],
  ["palmtree", 16, 8],
  ["palmtree", 2, 4],
];
const dry = (anchors, extra = []) => map(court, anchors, [...banks, ...extra]);
const flooded = (depth, anchors, extra = []) =>
  map(
    court.map((row, y) => row.replaceAll(".", y < depth ? "~" : "+")),
    anchors,
    [...banks, ...extra],
  );

export const heartMaps = {
  fruit: sand(
    [
      ["fruit", 7, 6, "pit pick"],
      ["crab", 12, 6, "sand"],
      ["shark", 9, 4, "landing"],
    ],
    [["palmtree", 6, 6]],
  ),
  sand: sand(
    [
      ["crab", 9, 6, "askCrab"],
      ["rope", 7, 7, "rope"],
      ["shark", 11, 4, "landing"],
    ],
    [["shell", 14, 6]],
  ),
  landing: sand([
    ["shark", 9, 5, "cord breakfast ride"],
    ["turtle", 12, 4, "reef"],
  ]),
  reef: sand(
    [
      ["turtle", 9, 5, "letter"],
      ["shell", 7, 6, "shell"],
      ["shark", 12, 4, "ride"],
    ],
    [
      ["boulder", 5, 4],
      ["boulder", 14, 5],
    ],
  ),
  ride: sea(
    [
      [null, 7, 6, "wake"],
      ["shark", 9, 5, "steer"],
      ["fish", 12, 6, "shoal"],
    ],
    [["gull", 5, 4]],
  ),
  shoal: sea([
    ["fish", 8, 6, "askFish"],
    ["gourd", 11, 6, "gourd"],
    ["boulder", 6, 4, "chart"],
    ["shark", 10, 4, "deep"],
  ]),
  deep: sea([
    ["shark", 9, 6, "who story"],
    [null, 6, 5, "gap"],
    ["fish", 12, 5, "message"],
  ]),
  squall: sea([["shark", 9, 6, "hold float"]]),
  story: sea(
    [
      ["shark", 9, 6, "tease home"],
      ["boulder", 12, 5, "gap"],
    ],
    [["gull", 5, 3]],
  ),
  gap: sea(
    [
      ["boulder", 7, 5, "coral"],
      [null, 9, 4, "dive swim"],
      ["shark", 12, 6, "story"],
    ],
    [["boulder", 11, 4]],
  ),
  message: sea([
    ["shark", 8, 6, "speak home"],
    ["fish", 11, 6, "court"],
  ]),
  home: sand(
    [
      ["shark", 9, 5, "tree friends"],
      ["fish", 11, 4, "message"],
    ],
    [["fruit", 8, 7]],
  ),
};
export const skyMaps = {
  yard: dry(
    [
      ["sun", 9, 6, "guests"],
      ["gourd", 7, 7, "gourd"],
      ["well", 6, 5, "well"],
      ["log", 12, 5, "wall"],
    ],
    [["stool", 11, 7]],
  ),
  well: dry([
    ["well", 8, 5, "line look"],
    ["elder", 10, 6, "advice"],
    ["reeds", 5, 6, "reeds"],
    ["log", 13, 5, "wall"],
  ]),
  reeds: sand(
    [
      ["reeds", 8, 5, "bend"],
      ["basket", 11, 6, "basket"],
      ["log", 6, 6, "wall"],
    ],
    [
      ["reeds", 7, 5],
      ["reeds", 10, 5],
    ],
  ),
  wall: dry(
    [
      ["rope", 11, 7, "rope"],
      ["sun", 9, 5, "note gate"],
      ["fire", 6, 6, "hearth"],
    ],
    [["log", 13, 4]],
  ),
  hearth: dry(
    [
      ["firepit", 8, 6, "carry"],
      ["sun", 11, 5, "gate"],
    ],
    [
      ["rack", 5, 4],
      ["stool", 7, 7],
    ],
  ),
  gate: flooded(6, [
    ["sun", 9, 5, "wait"],
    ["shell", 7, 6, "horn"],
    ["fish", 12, 5, "pool"],
    ["stool", 6, 4, "steps"],
  ]),
  pool: flooded(
    8,
    [
      ["fish", 9, 6, "sisters"],
      [null, 7, 5, "star"],
      ["sun", 12, 5, "steps"],
    ],
    [["stool", 5, 7]],
  ),
  steps: flooded(9, [
    ["sun", 9, 6, "listen ladder"],
    ["reeds", 6, 5, "sluice"],
    ["fish", 12, 6, "feast"],
  ]),
  gust: flooded(
    10,
    [
      ["basket", 8, 6, "brace"],
      ["sun", 11, 5, "call"],
    ],
    [["fish", 7, 5]],
  ),
  sluice: flooded(
    11,
    [
      ["reeds", 8, 6, "tips channel"],
      ["rope", 11, 5, "ladder"],
    ],
    [
      ["reeds", 6, 5],
      ["boulder", 7, 4],
    ],
  ),
  ladder: flooded(12, [
    [null, 7, 6, "glint"],
    ["rope", 9, 5, "climb"],
    ["sun", 12, 5, "help"],
  ]),
  roof: map(
    channel.map((row) => row.replaceAll("~", "+")),
    [
      [null, 7, 5, "reflection mirror"],
      ["sun", 10, 6, "above"],
    ],
  ),
};

for (const [ep, maps] of [
  [heart, heartMaps],
  [sky, skyMaps],
]) {
  for (const [id, s] of Object.entries(ep.scenes)) {
    for (const action of s.actions) {
      const to = action.effects?.to ?? action.check?.success.effects.to;
      if (maps[to]) maps[to].spawn[id] = maps[to].spawn.start;
    }
  }
}
