// Fuglen er den samme som i logoen (icons/logo-staende.png), tegnet som vektor.
// Kroppen er sporet fra logoen i et felt på 200 x 140 og flyttet 10 til høyre og 44 ned i 220 x 200.
// Fargene står i docs/designprofil.md. Antrekkene ligger oppå i samme rutenett.
const PETROL = "#073F3C";
const ORANGE = "#F5A623";
const ORANGE_DEEP = "#C97F0A";
const CREAM = "#FAF8F2";
const BODY = "M143.5 0.1C144.2 0.1 146.2 -0 147.5 -0C148.8 0 150.1 0.2 151.3 0.4C152.4 0.6 153.3 0.8 154.5 1.1C155.8 1.5 157.5 2 158.8 2.6C160.2 3.1 161.4 3.8 162.6 4.5C163.8 5.2 165.1 6.1 166.1 6.8C167 7.5 167.3 7.7 168.2 8.6C169.2 9.5 170.7 11.2 171.7 12.4C172.7 13.5 173.4 14.6 174 15.6C174.6 16.6 174.9 17 175.4 18.3C176 19.6 177 22.1 177.4 23.4C177.8 24.8 177.9 25.3 178 26.4C178.2 27.5 178.4 28.4 178.5 29.9C178.5 31.4 178.4 33.9 178.2 35.5C178 37.1 177.7 38.3 177.4 39.6C177 40.8 176.8 41.7 176.1 43C175.3 44.4 174.5 45.7 173 47.6C171.5 49.6 168.5 52.6 166.9 54.6C165.3 56.7 164.7 57.7 163.5 60C162.2 62.3 161.5 64 159.5 68.4C157.6 72.8 153.6 82.4 151.8 86.4C150 90.4 149.8 90.5 148.8 92.3C147.8 94.1 147.4 95 146 97.2C144.6 99.3 142.4 102.7 140.4 105.2C138.4 107.8 136.1 110.3 134.1 112.5C132 114.7 129.7 116.7 127.9 118.3C126 119.9 124.9 120.8 123 122.1C121.2 123.5 119 125 116.8 126.3C114.6 127.7 112.3 129 109.8 130.2C107.4 131.4 104.4 132.7 102 133.6C99.6 134.6 97.7 135.2 95.3 135.9C92.9 136.7 89.9 137.4 87.5 137.9C85.1 138.5 83.2 138.8 80.8 139.1C78.3 139.4 74.9 139.7 72.9 139.7C71 139.7 70.1 139.5 68.9 139.3C67.7 139.1 66.8 138.9 65.7 138.6C64.6 138.2 63.3 137.7 62.2 137.2C61.1 136.7 59.8 136 59 135.5C58.1 134.9 57.9 134.8 56.8 133.9C55.7 133 59.9 138.1 52.6 130C45.3 122 21.4 94.9 13.1 85.6C4.9 76.3 5.3 76.7 3.2 74C1.2 71.4 1.5 70.8 1 69.7C0.5 68.6 0.6 68.4 0.4 67.6C0.2 66.7 -0 65.8 0 64.6C0 63.4 0.2 61.7 0.6 60.3C0.9 58.9 1.6 57.4 2.1 56.3C2.6 55.1 3 54.6 3.7 53.6C4.5 52.5 5.8 51 6.7 50.1C7.7 49.1 8.3 48.7 9.4 47.9C10.6 47.1 12.4 46 13.7 45.4C15 44.8 16 44.5 17.2 44.2C18.5 43.9 19.9 43.7 21.3 43.6C22.7 43.5 24.2 43.6 25.6 43.8C27 44 28.3 44.3 29.6 44.7C30.9 45 32.1 45.5 33.4 46.1C34.6 46.7 35.8 47.3 37.1 48.1C38.5 48.9 40.2 50 41.5 50.9C42.8 51.8 43 51.9 45 53.7C46.9 55.5 51 59.3 53.3 61.6C55.6 64 56.8 65.4 58.8 67.6C60.7 69.8 63.8 73.5 64.9 74.8C66.1 76.1 65.4 75.3 65.6 75.4C65.9 75.5 66.1 75.5 66.4 75.4C66.6 75.3 64.3 78.6 67 74.8C69.7 71 78.5 58 82.4 52.5C86.2 47 87.1 45.8 90.2 41.7C93.3 37.7 97.6 32.1 100.9 28.3C104.2 24.4 106.9 21.5 109.8 18.6C112.8 15.7 116.3 12.8 118.7 10.8C121.1 8.9 122.8 7.9 124.4 6.9C125.9 5.9 126.6 5.5 127.9 4.9C129.1 4.3 130.3 3.7 131.6 3.1C132.9 2.6 134.2 2.1 135.7 1.6C137.1 1.2 139.3 0.7 140.5 0.4C141.8 0.2 142.7 0.2 143.2 0.1C143.7 0.1 142.8 0.1 143.5 0.1Z";
const BEAK = "174.7,16.2 197.6,26.6 200,29.1 198.7,33.1 176,43.6 178.5,36.6 178.7,28.8";

function eye(happy) {
  if (happy) {
    return `<path d="M144 34c3-7 13-7 16 0" fill="none" stroke="${CREAM}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return `<circle cx="152.3" cy="29.9" r="9.5" fill="${CREAM}"/>`;
}

function star(x, y, r, fill) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(angle) * radius).toFixed(1)},${(y + Math.sin(angle) * radius).toFixed(1)}`;
  }).join(" ");
  return `<polygon points="${points}" fill="${fill}" stroke="${fill}" stroke-width="2" stroke-linejoin="round"/>`;
}

// Antrekkene i fuglens eget rutenett (200 x 140). Halen er til venstre, hodet øverst til høyre.
function accessory(id) {
  if (id === "santa") {
    return `<path d="M117 11Q119-4 104-1Q116-36 148-27Q164-23 178 12Z" fill="#D32E42" stroke="#94273C" stroke-width="2.5"/>
      <path d="M119 5Q129-14 141-17Q128-4 133 8Z" fill="#AB2039"/>
      <g fill="#FFFAED" stroke="#BDAA94" stroke-width="2">
        <circle cx="102" cy="1" r="10"/>
        <path d="M115 6Q145-7 179 7Q186 12 177 21Q146 10 118 21Q110 16 115 6Z"/>
      </g>`;
  }
  if (id === "holly") {
    return `<g stroke="#8D2337" stroke-width="2.5" fill="#CE243C" stroke-linejoin="round">
      <path d="M112 54Q105 75 77 72L82 89Q115 91 128 57Z"/>
      <path d="M92 31Q119 53 162 56L157 74Q109 71 82 46Z"/>
      </g>
      <path d="M98 37L90 49M120 49L115 63M145 55L142 71M92 73L96 87" stroke="#FFF4D9" stroke-width="7"/>
      <circle cx="121" cy="58" r="8" fill="#FFC348" stroke="#A05A1C" stroke-width="2"/>
      <path d="M117 60H125" stroke="#964720" stroke-width="2"/>`;
  }
  if (id === "snow") {
    return [[28, 11, 1], [63, -18, 0.8], [188, 70, 0.85]].map(([x, y, scale]) =>
      `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#22829F" stroke-linecap="round" stroke-width="2.8" fill="none">
        ${[0, 60, 120].map(angle => `<path transform="rotate(${angle})" d="M0-13V13M-4-10L0-6L4-10M-4 10L0 6L4 10"/>`).join("")}
        <circle r="3.5" fill="#E5FCFF"/>
      </g>`).join("");
  }
  if (id === "shades") {
    return `<path d="M120 23l27 5M169 25l9 2" fill="none" stroke="${ORANGE}" stroke-width="5" stroke-linecap="round"/>
      <path d="M136 23q17-5 34-1l-2 11c-3 14-23 14-28 2Z" fill="#18253D" stroke="${ORANGE}" stroke-width="3"/>
      <path d="M151 25l-7 8m14-8-10 12" stroke="#A1E6E4" stroke-width="3" stroke-linecap="round"/>`;
  }
  if (id === "phones") {
    return `<path d="M119 32Q116-12 151-9Q175-8 179 21" fill="none" stroke="#332C68" stroke-width="11" stroke-linecap="round"/>
      <path d="M119 28Q116-12 151-9Q175-8 179 21" fill="none" stroke="#B39BE7" stroke-width="5"/>
      <g transform="rotate(18 119 35)">
        <rect x="106" y="17" width="25" height="37" rx="11" fill="#7256B5" stroke="#34296A" stroke-width="3"/>
        <ellipse cx="116" cy="36" rx="8" ry="13" fill="#C5AEFC"/>
        <path d="M114 32v8m4-11v13" stroke="#483383" stroke-width="2.8" stroke-linecap="round"/>
      </g>`;
  }
  if (id === "detective") {
    return `<g stroke="#603A26" stroke-width="2.5" stroke-linejoin="round">
      <path d="M119 9Q129-19 148-15Q173-16 179 10Z" fill="#D89857"/>
      <path d="M139 8Q140-10 148-15M163 7Q161-11 151-15" fill="none"/>
      <path d="M123 4Q152 1 176 6L199 16Q184 21 162 13L120 14L101 23L107 7Z" fill="#A4653C"/>
      <path d="M148-14Q121-20 133-27L148-18Q169-32 162-20Z" fill="#814831"/>
      <path d="M119 9L169 10" stroke="#FFE1AC" stroke-dasharray="4 5"/>
    </g>`;
  }
  if (id === "cape") {
    return `<path d="M105 40Q127 56 163 55L158 65Q119 65 99 47Z" fill="#E74A49" stroke="#9A2435" stroke-width="2"/>
      <circle cx="143" cy="59" r="9" fill="${ORANGE}" stroke="#9A2435" stroke-width="2"/>
      ${star(143,59,7,CREAM)}`;
  }
  if (id === "cap") {
    return `<path d="M117 12Q127 -20 158 -11Q177 -7 180 14Q148 2 117 12Z" fill="#398E92" stroke="${PETROL}" stroke-width="2.5"/>
      <path d="M145 -10Q155 -4 158 9" fill="none" stroke="${PETROL}" stroke-width="2"/>
      <path d="M155 9Q195 8 202 15Q191 22 162 15Z" fill="${ORANGE}" stroke="${PETROL}" stroke-width="2"/>
      <circle cx="144" cy="-12" r="4" fill="${ORANGE}"/>`;
  }
  if (id === "bandana") {
    return `<path d="M105 33Q136 56 166 53L143 99L128 70L92 75L105 57L84 47Z" fill="#E86A4D" stroke="#973E2E" stroke-width="2"/>
      <path d="M107 44Q133 62 158 61L143 85L131 64" stroke="${CREAM}" stroke-width="3" fill="none"/>
      <circle cx="113" cy="55" r="6" fill="${ORANGE}"/>`;
  }
  if (id === "bow") {
    return `<g transform="rotate(-20 20 56)"><path d="M20 56 2 44c-4 8-4 16 0 24zM20 56l18-12c4 8 4 16 0 24z" fill="${ORANGE}" stroke="${ORANGE_DEEP}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="56" r="5" fill="${ORANGE_DEEP}"/></g>`;
  }
  if (id === "beanie") {
    return `<path d="M118 8c6-22 50-26 62 2l-4 9c-14-14-40-14-54-2z" fill="${ORANGE}"/><path d="M116 10c20-12 46-11 64 2l-4 10c-16-11-40-11-56-1z" fill="${CREAM}" stroke="${ORANGE_DEEP}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  if (id === "scarf") {
    return `<path d="M93 30c18 18 42 30 72 32l-3 14c-32-2-58-16-78-36z" fill="${ORANGE}" stroke="${ORANGE_DEEP}" stroke-width="2" stroke-linejoin="round"/><path d="M134 64l10 32 13-4-8-28z" fill="${ORANGE}" stroke="${ORANGE_DEEP}" stroke-width="2" stroke-linejoin="round"/><path d="M106 40l-6 10M122 50l-4 11M140 57l-2 12" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>`;
  }
  if (id === "crown") {
    return `<path d="M126 -12l8 12 13-18 13 18 9-12v20h-43z" fill="${ORANGE}" stroke="${ORANGE_DEEP}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  if (id === "stars") {
    return `${star(36, 14, 10, ORANGE)}${star(70, -14, 7, ORANGE)}${star(196, -12, 8, ORANGE)}`;
  }
  return "";
}

const RANK = ["base", "bow", "beanie", "scarf", "crown", "stars"];

// Bare den store fuglen på Meg får rekvisitter og bevegelige lag.
const TRICKS = {
  cap: "Capsen på snei. Hei på deg!",
  beanie: "Lua spretter!",
  crown: "Jeg bukker og takker!",
  phones: "Dansepause!",
  detective: "Aha! Jeg fant et spor!",
  santa: "Oi! Hvor ble du av?",
  scarf: "Skjerf i vinden!",
  bandana: "Full fart i tørkleet!",
  cape: "Klar for avgang!",
  holly: "Ding, ding! Der var julebjella!",
  bow: "Se på halen min!",
  shades: "Så du at jeg blunket?",
  stars: "En snurr i stjernedryss!",
  snow: "Atsjo! Snø på nebbet!",
};

export function birdTricks(clothes) {
  return [clothes.head, clothes.neck, clothes.tail, clothes.effect]
    .map(id => id === "royal" ? "crown" : id)
    .filter(id => Object.hasOwn(TRICKS, id))
    .map(id => ({ id, message: TRICKS[id] }));
}

function props(clothes) {
  const lens = clothes.head === "detective" ? `<g class="trick-lens">
    <path d="M137 45l-24 25" stroke="#AD6427" stroke-width="11" stroke-linecap="round"/>
    <circle cx="152" cy="30" r="22" stroke="#513821" stroke-width="5" fill="#97E3EF" fill-opacity=".4"/>
    <path d="M141 22q4-7 13-6" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
  </g>` : "";
  const notes = clothes.head === "phones" ? `<path class="trick-notes" fill="#7256B5"
    d="M45 9v-28l34-7V3a8 7 0 1 1-6-7v-13l-22 5V9a8 7 0 1 1-6-7Z"/>` : "";
  const flakes = clothes.effect === "snow" ? `<g class="trick-flake">
    <path d="M191 13v-24m-10 6 20 12m0-12-20 12" stroke="#22829F" stroke-width="4" stroke-linecap="round"/>
  </g>` : "";
  return lens + notes + flakes;
}

export function birdMarkup(unlockId = "base", mood = "calm", decorative = false, interactive = false) {
  const reached = Math.max(0, RANK.indexOf(unlockId));
  const clothes = typeof unlockId === "object" && unlockId;
  const layers = clothes
    ? [clothes.tail, clothes.head === "royal" ? "beanie" : clothes.head, clothes.neck,
      clothes.head === "royal" ? "crown" : "", clothes.effect]
    : RANK.slice(1, reached + 1);
  const cape = clothes?.neck === "cape" ? `<path d="M120 42C72 10 50 62 4 10Q14 39 8 53Q57 99 118 57Z" fill="#E74A49" stroke="#9A2435" stroke-width="2.5"/>
    <path d="M105 44C72 27 45 71 14 33Q39 78 105 44" fill="#AC2539"/>` : "";
  const extras = layers.map(id => {
    const svg = accessory(id);
    return interactive && svg ? `<g class="piece-${id}">${svg}</g>` : svg;
  }).join("");
  return `
    <svg class="bird ${mood}" viewBox="0 0 220 200" ${decorative ? `aria-hidden="true"` : `role="img" aria-label="Fuglen"`}>
      <ellipse cx="128" cy="188" rx="52" ry="7" fill="#E9E4D6"/>
      <g transform="translate(10 44)">
        ${cape}<polygon points="${BEAK}" fill="${ORANGE}" stroke="${ORANGE}" stroke-width="3" stroke-linejoin="round"/>
        <path d="${BODY}" fill="${PETROL}"/>
        ${eye(mood === "happy")}
        ${extras}${interactive ? props(clothes) : ""}
      </g>
    </svg>
  `;
}

export function flameMarkup() {
  return `
    <svg class="flame" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 6c8 10 8 16 4 22 8-2 14 6 14 16a18 18 0 1 1-36 0c0-8 4-12 8-16 0 6 4 8 6 8-2-8 0-18 4-30z" fill="${ORANGE}"/>
      <path d="M32 28c4 6 4 10 2 14 4 0 8 4 8 8a10 10 0 1 1-20 0c0-4 2-6 4-8 0 3 2 4 3 4-1-4 1-10 3-18z" fill="#FCE9C4"/>
    </svg>
  `;
}
