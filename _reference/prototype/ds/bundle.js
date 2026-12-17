/* @ds-bundle: {"format":4,"namespace":"PanPan","components":[{"name":"PrimaryButton"},{"name":"TitlePill"},{"name":"BackButton"},{"name":"Panel"},{"name":"EmojiTile"},{"name":"NameLabel"},{"name":"ListRow"},{"name":"TextInput"},{"name":"RecipeCard"},{"name":"Shelf"},{"name":"Emoji"},{"name":"Plate"},{"name":"Bin"},{"name":"PickBar"},{"name":"StepTimer"}]} */
/* PanPan components and icon art. Their look comes from ds/panpan.css (the single source of truth for colours, type, shapes and motion).
   Icon drawings below use the same palette as the tokens in that file: INK is --brownie. */
(function () {
  "use strict";
  function h() { return window.React.createElement.apply(window.React, arguments); }
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }
  function omit(o, keys) { var r = {}; for (var k in o) if (keys.indexOf(k) < 0) r[k] = o[k]; return r; }

  /* ---- Food art: PanPan's own kawaii drawings, built into this file so nothing loads from outside ---- */
  var INK = "#5E3023", clipId = 0;
  /* B: a shape with a shaded crescent and a chunky outline */
  function B(d, fill, shade) {
    var id = "c" + (++clipId);
    return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')"><path d="' + d + '" fill="' + shade + '"/><path d="' + d + '" fill="' + fill + '" transform="translate(-2.5 -3.5)"/></g><path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function L(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function P(d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; }
  function O(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'; }
  function OO(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" stroke="' + INK + '" stroke-width="3"/>'; }
  /* H: the glossy highlight */
  function H(d) { return '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3.5" stroke-linecap="round"/>'; }
  /* F: the face. x,y = centre between the eyes, w = half the gap, m = 0 smile, 1 open, 2 cat, 3 small o */
  function F(x, y, w, m) {
    w = w || 9;
    var s = '<ellipse cx="' + (x - w - 5) + '" cy="' + (y + 4) + '" rx="3.6" ry="2.3" fill="#F58F85"/><ellipse cx="' + (x + w + 5) + '" cy="' + (y + 4) + '" rx="3.6" ry="2.3" fill="#F58F85"/>';
    [-w, w].forEach(function (d) { s += O(x + d, y, 3.6, INK) + O(x + d + 1.2, y - 1.3, 1.4, "#fff"); });
    if (m === 1) s += '<path d="M' + (x - 3.5) + ' ' + (y + 2.5) + 'H' + (x + 3.5) + 'Q' + (x + 3) + ' ' + (y + 8.5) + ' ' + x + ' ' + (y + 8.5) + 'Q' + (x - 3) + ' ' + (y + 8.5) + ' ' + (x - 3.5) + ' ' + (y + 2.5) + 'Z" fill="#D84B45" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    else if (m === 2) s += L('M' + (x - 4) + ' ' + (y + 3) + 'q2 3 4 0q2 3 4 0', INK, 2);
    else if (m === 3) s += O(x, y + 5, 2, INK);
    else s += L('M' + (x - 3) + ' ' + (y + 3) + 'Q' + x + ' ' + (y + 7.5) + ' ' + (x + 3) + ' ' + (y + 3), INK, 2.2);
    return s;
  }
  var LEAF = "#7CC95A", LEAF_D = "#57A43D";
  /* Path helpers: circle, ellipse and rounded rectangle, for use inside B() */
  function pc(x, y, r) { return pe(x, y, r, r); }
  function pe(x, y, rx, ry) { return "M" + (x - rx) + " " + y + "A" + rx + " " + ry + " 0 1 1 " + (x + rx) + " " + y + "A" + rx + " " + ry + " 0 1 1 " + (x - rx) + " " + y + "Z"; }
  function pr(x, y, w, h, r) { return "M" + (x + r) + " " + y + "H" + (x + w - r) + "Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + "V" + (y + h - r) + "Q" + (x + w) + " " + (y + h) + " " + (x + w - r) + " " + (y + h) + "H" + (x + r) + "Q" + x + " " + (y + h) + " " + x + " " + (y + h - r) + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "Z"; }
  var ART = {
    milk: function () { return B("M24 13H40L48 27H16Z", "#BFE0F5", "#94C4E4") + B("M16 27H48V54Q48 59 43 59H21Q16 59 16 54Z", "#FFFFFF", "#E6DDD2") + B("M24 7H40V13H24Z", "#E7F3FB", "#BFE0F5") + H("M21 33V38") + F(32, 41, 8, 1); },
    eggs: function () { return B("M32 5C44 5 53 26 53 40C53 52 43 60 32 60C21 60 11 52 11 40C11 26 20 5 32 5Z", "#FFF6E6", "#EBD6B8") + H("M22 20Q19 25 18 31") + F(32, 38, 9, 0); },
    cheese: function () { return B("M6 40L44 13Q56 19 58 40Z", "#FFE48C", "#FFD45C") + B("M6 40H58V53Q58 57 54 57H10Q6 57 6 53Z", "#FFD045", "#EFA92B") + O(43, 29, 4.2, "#EFA92B") + O(30, 33, 2.6, "#EFA92B") + O(12, 50, 2.6, "#EFA92B") + O(52, 50, 2.6, "#EFA92B") + F(32, 45, 8, 2); },
    butter: function () { return B("M8 30L19 18H57L46 30Z", "#FFF0A8", "#FFE680") + B("M46 30L57 18V42L46 54Z", "#F2C94F", "#DFAE35") + B("M8 30H46V54H8Z", "#FFE27A", "#F4C94F") + F(27, 40, 8, 0); },
    chicken: function () { return L("M28 42L13 54", INK, 11) + O(9, 51, 5.8, INK) + O(15, 58, 5.8, INK) + L("M28 42L13 54", "#FFF3DF", 5) + O(9, 51, 3.2, "#FFF3DF") + O(15, 58, 3.2, "#FFF3DF") + B("M30 7C47 4 60 18 57 33C54 46 40 51 29 45C18 38 15 16 30 7Z", "#E19A4C", "#BF7330") + H("M27 15Q23 19 22 25") + F(38, 26, 7.5, 1); },
    steak: function () { return B("M14 13C26 3 50 5 56 21C62 38 50 57 34 57C20 59 5 47 7 32C7 24 9 18 14 13Z", "#E0625C", "#B8403E") + L("M46 13C53 19 56 31 51 42", "#FBD3C8", 3.5) + OO(19, 24, 6, "#FFF3DF") + F(35, 38, 8, 0); },
    bacon: function () { return B("M9 15C19 6 30 20 40 12C46 8 52 8 57 12V47C49 41 42 47 34 53C26 59 18 47 9 53Z", "#E2736A", "#BF5049") + L("M12 21C22 13 30 27 40 19C46 15 50 15 54 19", "#FCDCCB", 3.5) + L("M12 47C21 41 26 52 34 46C42 40 48 36 54 41", "#FCDCCB", 3.5) + F(33, 30, 8, 2); },
    fish: function () { return B("M45 32L60 17Q63 32 60 47Z", "#F2B56B", "#DB9143") + B("M28 16Q34 7 42 9Q41 16 40 21Z", "#F2B56B", "#DB9143") + B("M5 32C11 13 36 11 49 30C51 32 51 34 49 36C36 53 11 51 5 32Z", "#8CCBEE", "#5FA6D0") + L("M37 24Q41 32 37 41", "#5FA6D0", 2.5) + F(21, 31, 6.5, 0); },
    yoghurt: function () { return B("M14 24H50L46 54Q45.500 59 41 59H23Q18.500 59 18 54Z", "#FFFFFF", "#E8DFD4") + B("M10 17Q10 14 13 14H51Q54 14 54 17V22Q54 25 51 25H13Q10 25 10 22Z", "#F7A9BF", "#E2829E") + H("M16 19H24") + F(32, 39, 8, 1); },
    juice: function () { return L("M40 20V7L50 4", INK, 8) + L("M40 20V7L50 4", "#F58F85", 3.5) + B("M16 22Q16 18 20 18H44Q48 18 48 22V54Q48 59 43 59H21Q16 59 16 54Z", "#FFB650", "#EC8B2C") + H("M22 24V30") + F(32, 39, 8, 0) + P("M26 50Q32 55 38 50Q38 54 32 54Q26 54 26 50Z", "#EC8B2C"); },
    tomato: function () { return B("M32 16C48 10 60 22 58 38C56 52 44 59 32 59C20 59 8 52 6 38C4 22 16 10 32 16Z", "#F0604F", "#CB3D34") + B("M32 5L35 13L46 11L39 19L44 25L34 22L32 27L30 22L20 25L25 19L18 11L29 13Z", LEAF, LEAF_D) + H("M14 28Q12 33 13 37") + F(32, 39, 10, 1); },
    pepper: function () { return B("M27 18Q28 8 37 5L40 11Q35 13 36 18Z", "#4F9A3A", "#3C7F2E") + B("M32 18C40 12 57 14 57 30C57 44 50 59 42 59C38 59 36 57 32 57C28 57 26 59 22 59C14 59 7 44 7 30C7 14 24 12 32 18Z", LEAF, LEAF_D) + L("M23 22Q20 38 24 54M41 22Q44 38 40 54", LEAF_D, 2) + H("M13 26Q11 31 12 36") + F(32, 37, 8, 0); },
    broccoli: function () { return B("M24 40H40L43 55Q43 59 39 59H25Q21 59 21 55Z", "#C4E490", "#9CC868") + B("M16 42C3 42 1 24 14 22C14 7 32 3 38 13C51 9 61 24 53 35C56 44 44 48 38 44C30 48 22 48 16 42Z", "#66BC4E", "#428F36") + H("M15 28Q13 25 16 23") + F(32, 29, 9, 1); },
    lettuce: function () { return B("M32 6C38 2 44 8 46 12C52 10 58 16 56 24C62 28 60 38 54 40C56 48 48 56 42 54C38 60 26 60 22 54C16 56 8 48 10 40C4 38 2 28 8 24C6 16 12 10 18 12C20 8 26 2 32 6Z", "#AFE078", "#7ABC4E") + L("M16 22Q20 18 24 19M48 22Q44 18 40 19M14 44Q18 49 23 48M50 44Q46 49 41 48", "#7ABC4E", 2.5) + F(32, 33, 9, 2); },
    cucumber: function () { return '<g transform="rotate(20 32 32)">' + B("M18 16C18 2 46 2 46 16V48C46 62 18 62 18 48Z", "#79C664", "#519E44") + L("M26 11V15M38 11V15M38 48V52M26 48V52", "#519E44", 2.5) + H("M23 19V27") + "</g>" + F(32, 31, 7.5, 0); },
    mushroom: function () { return B("M22 37H42C45 46 45 59 38 60H26C19 59 19 46 22 37Z", "#FFF3DF", "#E8D3B4") + B("M5 33C5 13 20 5 32 5C44 5 59 13 59 33Q59 39 52 39H12Q5 39 5 33Z", "#F0604F", "#CB3D34") + O(20, 21, 4.5, "#FFF3DF") + O(36, 15, 3.5, "#FFF3DF") + O(47, 27, 4, "#FFF3DF") + F(32, 47, 5.5, 0); },
    carrot: function () { return B("M32 19C25 15 20 8 23 3Q30 5 32 12Q34 5 41 3Q44 8 39 15Q36 18 32 19Z", LEAF, LEAF_D) + B("M19 22C23 16 41 16 45 22C49 28 41 51 34 59Q32 61 30 59C23 51 15 28 19 22Z", "#F9963F", "#DA6D20") + L("M40 40H36M27 48H31", "#DA6D20", 2.5) + F(32, 29, 7, 1); },
    lemon: function () { return B("M36 11Q40 3 50 5Q48 13 39 14Z", LEAF, LEAF_D) + B("M3 34Q8 31 10 28C14 16 24 10 32 10C42 10 50 16 54 28Q58 31 61 34Q57 38 54 40C50 52 42 59 32 59C22 59 14 52 10 40Q6 38 3 34Z", "#FFDF5E", "#F0B82A") + H("M16 26Q14 29 14 33") + F(32, 36, 9, 0); },
    bread: function () { return B("M14 28C4 24 6 7 20 7H44C58 7 60 24 50 28V54Q50 59 45 59H19Q14 59 14 54Z", "#E9B26B", "#CF8F47") + P("M18 26C11 22 12 12 21 12H43C52 12 53 22 46 26V52Q46 55 43 55H21Q18 55 18 52Z", "#FFEFD2") + F(32, 34, 8, 1); },
    rice: function () { return B("M11 36C8 16 24 9 32 12C42 7 56 18 53 36Z", "#FFFFFF", "#E7E0D5") + L("M23 20l2 2M36 17l3 1M43 26l2-2M29 27l2 1", "#D8CDBE", 2.5) + B("M7 34H57C57 49 46 60 32 60C18 60 7 49 7 34Z", "#9AD0F0", "#6AAED6") + H("M15 40Q17 45 21 48") + F(32, 43, 8, 0); },
    pasta: function () { return B("M11 36C8 18 22 11 32 13C44 9 56 20 53 36Z", "#F9DB7E", "#E8BB4F") + L("M16 32C18 22 28 20 32 28M26 18C34 14 44 20 46 32M34 32C36 26 40 26 42 32", "#E0A93E", 2.5) + B("M22 17C24 7 42 7 44 17C44 22 38 21 33 22C28 23 22 22 22 17Z", "#E8574A", "#C43B33") + B("M7 34H57C57 49 46 60 32 60C18 60 7 49 7 34Z", "#FFFFFF", "#E7E0D5") + F(32, 43, 8, 1); },
    tins: function () { return B("M14 14H50V52C50 62 14 62 14 52Z", "#E8665C", "#C2463F") + P("M15 22H49V49H15Z", "#FFF3DF") + B("M14 14C14 5 50 5 50 14C50 23 14 23 14 14Z", "#DADDE0", "#B7BCC2") + L("M22 14C25 11 39 11 42 14", "#B7BCC2", 2) + F(32, 34, 8, 0); },
    honey: function () { return B("M14 23C7 28 7 53 18 59H46C57 53 57 28 50 23Z", "#FFBE3C", "#EA9316") + B("M15 15Q15 11 19 11H45Q49 11 49 15V20Q49 24 45 24H19Q15 24 15 20Z", "#F0604F", "#CB3D34") + H("M15 32Q13 38 14 44") + F(32, 39, 9, 1); },
    salt: function () { return B("M19 21H45L49 54Q49 59 44 59H20Q15 59 15 54Z", "#F7F5F0", "#DFD8CD") + B("M19 22C19 7 45 7 45 22Z", "#C9D5DE", "#A3B3C0") + O(26, 16, 1.5, INK) + O(32, 13, 1.5, INK) + O(38, 16, 1.5, INK) + H("M22 28V34") + F(32, 40, 7.5, 3); },
    onion: function () { return L("M28 59V62M36 59V62", INK, 2.5) + B("M32 6C33 13 37 16 43 20C55 26 59 38 53 48C47 58 38 59 32 59C26 59 17 58 11 48C5 38 9 26 21 20C27 16 31 13 32 6Z", "#E0A964", "#BB7E38") + L("M22 25C18 32 18 42 21 50M42 25C46 32 46 42 43 50", "#BB7E38", 2.2) + F(32, 39, 8, 2); },
    garlic: function () { return B("M32 5C34 13 38 16 44 22C54 30 57 46 46 55C40 61 36 58 32 56C28 58 24 61 18 55C7 46 10 30 20 22C26 16 30 13 32 5Z", "#FBF4E9", "#E4D5C3") + L("M25 22Q21 26 20 32M39 22Q43 26 44 32", "#C7A7CF", 2.5) + F(32, 40, 8, 0); },
    potato: function () { return B("M16 13C28 3 50 7 56 23C62 40 52 57 36 59C20 61 5 51 5 34C5 26 10 18 16 13Z", "#DFB576", "#BC8F50") + O(47, 20, 1.6, "#A77A3F") + O(16, 47, 1.6, "#A77A3F") + O(43, 50, 1.6, "#A77A3F") + O(24, 16, 1.6, "#A77A3F") + F(32, 35, 9, 1); },
    apple: function () { return L("M32 20Q31 12 35 6", INK, 3.5) + B("M36 13C40 4 51 3 56 7C52 15 43 18 36 13Z", LEAF, LEAF_D) + B("M32 20C40 12 59 14 59 34C59 50 46 60 40 60C36 60 34 58 32 58C30 58 28 60 24 60C18 60 5 50 5 34C5 14 24 12 32 20Z", "#F2574F", "#C93434") + H("M13 27Q11 32 12 37") + F(32, 39, 10, 0); },
    banana: function () { return B("M11 8C8 31 24 54 53 55Q59 55 59 49C59 46 57 44 54 44C41 40 29 27 25 8Q24 4 19 4H15Q12 4 11 8Z", "#FFDF5E", "#F0B82A") + P("M12 5H24V9H11Z", "#8A5E2C") + P("M55 44Q59 45 59 49Q59 54 54 55Z", "#8A5E2C") + F(27, 34, 5, 0); },
    avocado: function () { return B("M32 4C42 4 44 17 48 25C55 36 57 58 32 60C7 58 9 36 16 25C20 17 22 4 32 4Z", "#5B8F45", "#416F32") + P("M32 10C39 10 40 21 44 28C50 38 51 54 32 55C13 54 14 38 20 28C24 21 25 10 32 10Z", "#DDEB95") + OO(32, 43, 9, "#B07A45") + H("M28 40Q28 38 30 37") + F(32, 26, 6, 0); },
    /* ---- More foods (Nov 2026): same helpers, same kawaii style ---- */
    orange: function () { return L("M32 13V9", INK, 3.5) + B(pc(32, 36, 24), "#FFA94D", "#EE8A2A") + B("M33 12Q37 4 46 6Q44 13 35 13Z", LEAF, LEAF_D) + O(18, 26, 1.3, "#E07B1E") + O(47, 28, 1.3, "#E07B1E") + O(22, 52, 1.3, "#E07B1E") + O(44, 51, 1.3, "#E07B1E") + H("M15 30Q13 35 14 40") + F(32, 38, 9, 0); },
    lime: function () { return B(pe(32, 35, 26, 20), "#A6D96A", "#7DBA45") + B("M33 15Q38 7 47 9Q44 16 35 16Z", LEAF, LEAF_D) + H("M12 31Q11 35 12 38") + F(32, 36, 9, 0); },
    grapes: function () { var g = "#B58BE0", d = "#8E62C2"; return L("M32 12Q31 7 35 4", INK, 3.5) + B("M34 11Q40 3 50 6Q46 13 36 13Z", LEAF, LEAF_D) + B(pc(20, 24, 9), g, d) + B(pc(44, 24, 9), g, d) + B(pc(32, 19, 9), g, d) + B(pc(18, 41, 9), g, d) + B(pc(46, 41, 9), g, d) + B(pc(32, 52, 9), g, d) + B(pc(32, 36, 13), g, d) + H("M24 31Q23 33 23 35") + F(32, 35, 5, 0); },
    strawberry: function () { return B("M32 58C20 54 8 40 9 28C10 18 20 15 32 18C44 15 54 18 55 28C56 40 44 54 32 58Z", "#F25C5C", "#CC3B3B") + B("M32 21L21 13L28 13L32 5L36 13L43 13Z", LEAF, LEAF_D) + P(pe(18, 26, 1.4, 2), "#FFE38A") + P(pe(46, 26, 1.4, 2), "#FFE38A") + P(pe(14, 35, 1.4, 2), "#FFE38A") + P(pe(50, 35, 1.4, 2), "#FFE38A") + P(pe(22, 46, 1.4, 2), "#FFE38A") + P(pe(42, 46, 1.4, 2), "#FFE38A") + P(pe(32, 51, 1.4, 2), "#FFE38A") + F(32, 32, 7, 1); },
    cherries: function () { return L("M20 34Q24 18 40 8M44 34Q42 20 40 8", INK, 3.5) + B("M40 8Q48 1 57 7Q48 14 40 8Z", LEAF, LEAF_D) + B(pc(20, 46, 13), "#E8414E", "#B82734") + B(pc(44, 46, 13), "#E8414E", "#B82734") + H("M12 42Q11 45 12 48") + F(20, 46, 4, 0) + F(44, 46, 4, 2); },
    pear: function () { return L("M32 10Q31 5 34 3", INK, 3.5) + B("M34 9Q40 2 47 5Q43 11 35 10Z", LEAF, LEAF_D) + B("M32 9C38 9 40 16 41 23C50 29 56 39 54 48C52 57 43 60 32 60C21 60 12 57 10 48C8 39 14 29 23 23C24 16 26 9 32 9Z", "#C8DE6A", "#A3BE45") + H("M17 38Q15 43 16 47") + F(32, 44, 8, 0); },
    peach: function () { return B("M32 14C44 8 58 18 58 34C58 50 46 59 32 59C18 59 6 50 6 34C6 18 20 8 32 14Z", "#FFB38A", "#F28C6B") + L("M32 15Q35 20 35 25", "#E9775A", 2.5) + B("M33 13Q37 4 47 5Q45 13 35 14Z", LEAF, LEAF_D) + H("M13 28Q11 33 12 38") + F(32, 39, 9, 1); },
    pineapple: function () { return B("M26 23Q19 11 21 4Q29 10 32 18Q34 8 41 2Q45 12 38 23Z", LEAF, LEAF_D) + B(pe(32, 41, 19, 19), "#FFCF4A", "#EBA52A") + L("M18 30l3 3l3-3M40 30l3 3l3-3M17 49l3 3l3-3M41 49l3 3l3-3M29 55l3 3l3-3", "#C9862A", 2) + F(32, 40, 8, 0); },
    watermelon: function () { return B("M4 22H60C60 40 47 57 32 57C17 57 4 40 4 22Z", "#5DBB4A", "#3E9435") + P("M9 24H55C55 37 44 51 32 51C20 51 9 37 9 24Z", "#FF6F7A") + L("M4 22H60", INK, 3.5) + P(pe(15, 28, 1.3, 2), INK) + P(pe(49, 28, 1.3, 2), INK) + P(pe(24, 45, 1.3, 2), INK) + P(pe(40, 45, 1.3, 2), INK) + F(32, 31, 8, 1); },
    kiwi: function () { var s = "", i, a; for (i = 0; i < 12; i++) { a = i * Math.PI / 6; s += P(pe(32 + 18 * Math.cos(a), 33 + 18 * Math.sin(a), 1.4, 1.4), "#3E2A1A"); } return B(pc(32, 33, 26), "#9A7448", "#76552F") + P(pc(32, 33, 22), "#9BD35A") + P(pc(32, 33, 11), "#E4F5C2") + s + F(32, 32, 6, 0); },
    blueberries: function () { var b = "#6E8FE0", d = "#4B6CC0"; return B(pc(19, 42, 13), b, d) + B(pc(45, 42, 13), b, d) + B(pc(32, 35, 15), b, d) + L("M27 23L32 26L37 23", "#2E4A8F", 2.5) + H("M22 32Q21 35 22 38") + F(32, 36, 6, 0); },
    mango: function () { return L("M37 12Q37 9 39 6", INK, 3) + B("M38 10Q44 2 54 4Q50 12 40 12Z", LEAF, LEAF_D) + B("M14 22C24 6 50 6 56 24C62 42 48 58 30 58C14 58 4 40 14 22Z", "#FFC247", "#F29A2E") + H("M14 30Q12 35 13 40") + F(32, 36, 9, 0); },
    coconut: function () { return B(pc(32, 34, 25), "#B88A5C", "#966A40") + O(26, 17, 2.2, "#5A3A22") + O(38, 17, 2.2, "#5A3A22") + O(32, 23, 2.2, "#5A3A22") + L("M12 30l3 2M49 27l3-2M11 42l3 1M50 43l3-1M20 54l2-2M42 54l-2-2", "#E2C39C", 2) + F(32, 38, 9, 1); },
    corn: function () { return B("M20 14C20 4 44 4 44 14V48C44 58 20 58 20 48Z", "#FFD84D", "#F0B429") + L("M26 12H38M25 17H39", "#E8A92A", 2) + B("M20 30C10 36 8 50 18 60H30C24 54 22 44 22 36Z", LEAF, LEAF_D) + B("M44 30C54 36 56 50 46 60H34C40 54 42 44 42 36Z", LEAF, LEAF_D) + F(32, 26, 5, 0); },
    chilli: function () { return B("M8 22Q6 14 12 10L16 14Q12 16 13 21Z", LEAF, LEAF_D) + B("M10 22C14 16 22 18 28 22C38 28 46 40 58 52Q60 56 55 56C38 54 20 46 12 34C9 30 8 26 10 22Z", "#F0473C", "#C42B26") + H("M15 25Q14 28 15 30") + F(24, 32, 5, 0); },
    aubergine: function () { return B("M40 14C50 16 56 28 52 40C48 54 36 60 24 58C12 56 6 46 10 36C14 28 22 24 28 20C32 16 36 13 40 14Z", "#9A66C4", "#73479E") + B("M36 15Q37 6 46 6L44 10Q50 10 54 16Q46 16 42 21Q38 19 36 15Z", LEAF, LEAF_D) + H("M14 40Q13 44 15 47") + F(30, 40, 7, 0); },
    "sweet potato": function () { return L("M9 34L4 37M56 31L61 28", INK, 3) + B("M8 34C8 22 22 16 34 17C48 18 58 26 58 34C58 44 46 52 32 52C18 52 8 46 8 34Z", "#D9775A", "#B4553D") + O(46, 24, 1.5, "#9E4632") + O(18, 44, 1.5, "#9E4632") + O(48, 44, 1.5, "#9E4632") + F(32, 34, 8, 1); },
    peas: function () { var p = "#A6E07A", d = "#7CC95A"; return B("M6 36C10 22 24 16 36 16C48 16 58 22 58 30C58 42 44 50 30 50C18 50 8 46 6 36Z", "#6FBF4E", "#4E9A38") + B(pc(20, 20, 6), p, d) + B(pc(32, 17, 6.5), p, d) + B(pc(44, 20, 6), p, d) + F(32, 35, 8, 0); },
    spinach: function () { return L("M32 56V62", INK, 3.5) + B("M30 58C14 52 6 34 14 18C20 8 30 10 32 22C34 10 46 6 52 16C60 30 50 52 34 58Z", "#4FA843", "#357F2E") + L("M20 24Q24 28 26 32M44 24Q40 28 38 32", "#8FD27A", 2.2) + F(32, 40, 8, 0); },
    cauliflower: function () { return B("M6 40C10 54 24 60 32 60C40 60 54 54 58 40C50 46 42 46 32 46C22 46 14 46 6 40Z", LEAF, LEAF_D) + B("M14 40C4 38 4 24 14 22C14 10 28 4 34 12C44 6 58 14 54 26C62 32 56 42 48 42C42 46 22 46 14 40Z", "#FFF8EA", "#E8DCC4") + L("M19 21q3-3 6 0M38 16q3-3 6 0M47 30q3-3 6 0", "#E0D2B6", 2.2) + F(32, 31, 8, 1); },
    celery: function () { return B("M22 58L18 22Q18 18 22 18H42Q46 18 46 22L42 58Z", "#B9E38A", "#93C765") + B("M20 20C12 14 14 4 22 6C24 0 32 0 34 6C38 0 48 2 46 10C54 10 54 20 44 20Z", LEAF, LEAF_D) + L("M28 44V54M36 44V54", "#93C765", 2.2) + F(32, 32, 6, 0); },
    courgette: function () { return '<g transform="rotate(-30 32 32)">' + B("M27 7Q27 3 32 3Q37 3 37 7V10H27Z", "#A5C36A", "#7F9E48") + B("M19 16C19 6 45 6 45 16V50C45 60 19 60 19 50Z", "#4E9A3A", "#357328") + L("M25 18V26M39 40V48", "#7CC95A", 2.2) + "</g>" + F(32, 32, 6, 0); },
    beetroot: function () { return B("M28 20Q18 10 22 2Q30 6 31 18Z", LEAF, LEAF_D) + B("M34 19Q40 6 50 6Q48 16 36 20Z", LEAF, LEAF_D) + L("M32 57Q31 60 34 61", INK, 3) + B(pc(32, 38, 20), "#D24C82", "#A82E62") + H("M18 34Q17 38 18 41") + F(32, 38, 8, 0); },
    radish: function () { return B("M30 22Q20 12 24 4Q32 8 32 20Z", LEAF, LEAF_D) + B("M34 22Q40 8 50 8Q46 18 36 22Z", LEAF, LEAF_D) + L("M32 59V62", INK, 2.5) + B("M32 22C44 22 52 30 50 40C48 50 40 56 32 60C24 56 16 50 14 40C12 30 20 22 32 22Z", "#F06292", "#C93F6E") + H("M19 34Q18 37 19 40") + F(32, 40, 7, 1); },
    ginger: function () { return B("M8 36C6 28 14 24 20 26C22 18 30 16 34 22C38 16 48 16 50 24C58 24 60 34 54 38C56 46 46 50 40 46C34 52 22 52 18 46C10 48 6 42 8 36Z", "#E8C27A", "#C99B4E") + L("M14 31Q16 35 15 39M50 31Q48 35 49 39", "#B58842", 2) + F(32, 37, 8, 0); },
    herbs: function () { return L("M32 46V61", INK, 4) + B("M30 50C14 48 6 34 12 20C22 22 30 34 30 50Z", "#5DBE4E", "#3F9A36") + B("M34 50C50 48 58 34 52 20C42 22 34 34 34 50Z", "#5DBE4E", "#3F9A36") + B("M32 46C20 40 18 20 32 6C46 20 44 40 32 46Z", "#6FCB5A", "#4DA640") + F(32, 28, 4, 0); },
    cabbage: function () { return B(pc(32, 34, 25), "#B6E08A", "#8CC260") + L("M11 28Q16 36 13 46M53 28Q48 36 51 46M24 14Q32 20 40 14", "#8CC260", 2.5) + F(32, 37, 9, 0); },
    sausages: function () { return '<g transform="rotate(-20 32 24)">' + B(pr(8, 15, 48, 17, 8.5), "#C9654A", "#A44A35") + "</g>" + '<g transform="rotate(-20 32 45)">' + B(pr(10, 36, 44, 18, 9), "#D9734E", "#B4533A") + H("M16 41H26") + "</g>" + F(32, 45, 6, 0); },
    ham: function () { return L("M46 19L56 9", INK, 10) + L("M46 19L56 9", "#FFF3DF", 4.5) + B(pe(30, 37, 24, 20), "#F7A3A9", "#E07F88") + P(pe(30, 37, 18, 14), "#FBC4C6") + F(30, 37, 8, 0); },
    mince: function () { return B("M8 36C8 24 20 18 32 20C44 18 56 24 56 36Z", "#D9625A", "#B4433D") + L("M16 30q2-2 4 0M28 25q2-2 4 0M40 28q2-2 4 0M22 33q2-2 4 0M36 33q2-2 4 0", "#F4B0A6", 2) + B("M6 34H58L54 54Q53 58 49 58H15Q11 58 10 54Z", "#9AD0F0", "#6AAED6") + F(32, 44, 8, 0); },
    prawns: function () { return B("M33 14L22 6L24 16L18 22L32 18Z", "#FF9A76", "#EC7452") + L("M14 44Q6 40 4 30M14 48Q6 50 3 44", "#EC7452", 2) + B("M40 8C54 10 60 26 56 38C52 50 40 58 26 56C16 55 10 48 12 42C14 36 22 36 28 38C36 40 42 34 42 26C42 20 36 16 32 14C30 10 34 7 40 8Z", "#FF9A76", "#EC7452") + L("M44 12Q48 16 46 22M52 18Q54 24 50 28M56 30Q54 34 50 34", "#FFD0BC", 2.2) + F(32, 45, 6, 0); },
    salmon: function () { return B("M6 28C10 18 24 14 36 16C48 18 58 24 58 32C58 42 46 48 32 48C18 48 6 40 6 28Z", "#FF9F7A", "#E87A57") + L("M46 20Q42 32 46 44M54 24Q51 32 54 40", "#FFD5C2", 2.5) + F(26, 31, 7, 0); },
    tofu: function () { return B("M8 30L19 18H57L46 30Z", "#FFFFFF", "#EEE8DD") + B("M46 30L57 18V42L46 54Z", "#E8E1D4", "#D4CABA") + B("M8 30H46V54H8Z", "#FBF8F2", "#E8E1D4") + F(27, 40, 8, 1); },
    cream: function () { return B("M24 15H40L48 27H16Z", "#FFE0A3", "#F4C46A") + B("M16 27H48V54Q48 59 43 59H21Q16 59 16 54Z", "#FFFDF7", "#ECE3D3") + B("M26 9H38V15H26Z", "#F4C46A", "#DCA548") + H("M21 33V38") + F(32, 41, 8, 0); },
    "ice cream": function () { return B("M14 28C10 18 18 10 26 14C30 6 42 6 44 14C52 12 56 22 50 28Z", "#FFF3DF", "#EED9B7") + O(24, 20, 1.5, "#F7A9BF") + O(38, 14, 1.5, "#7CC95A") + O(44, 22, 1.5, "#9AD0F0") + B("M12 26H52L47 56Q46 60 41 60H23Q18 60 17 56Z", "#F7C5D8", "#E59CBA") + F(32, 42, 8, 0); },
    beans: function () { return B("M14 14H50V52C50 62 14 62 14 52Z", "#F28B3C", "#D86B22") + P("M15 22H49V49H15Z", "#FFF3DF") + P(pe(22, 27, 3.2, 2.2), "#E8743A") + P(pe(30, 26, 3.2, 2.2), "#E8743A") + P(pe(38, 27, 3.2, 2.2), "#E8743A") + P(pe(45, 26, 2.6, 2.2), "#E8743A") + B("M14 14C14 5 50 5 50 14C50 23 14 23 14 14Z", "#DADDE0", "#B7BCC2") + F(32, 38, 8, 0); },
    croissant: function () { return B("M4 40C6 30 14 26 20 28C22 18 28 14 32 14C36 14 42 18 44 28C50 26 58 30 60 40C54 38 50 40 46 44C40 50 24 50 18 44C14 40 10 38 4 40Z", "#F2B65E", "#D99236") + L("M14 31Q16 35 15 39M50 31Q48 35 49 39", "#C77F2C", 2.5) + H("M27 20Q25 22 25 25") + F(32, 31, 4, 0); },
    bagel: function () { return B(pc(32, 34, 25), "#E6A957", "#C7863A") + OO(32, 29, 6, "#FBF6EF") + L("M18 22l2 1M44 20l2-1M24 14l1 2M40 14l-1 2M14 33h2M49 31l2 1", "#FFF3DF", 2.2) + F(32, 46, 6, 0); },
    cereal: function () { return B(pr(14, 8, 36, 52, 5), "#F7D046", "#E3AE24") + P(pc(32, 26, 10), "#FFF3DF") + '<circle cx="28" cy="24" r="3.2" stroke="#E8743A" stroke-width="2.4"/><circle cx="36" cy="25" r="3.2" stroke="#E8743A" stroke-width="2.4"/><circle cx="31" cy="30" r="3.2" stroke="#E8743A" stroke-width="2.4"/>' + F(32, 46, 8, 0); },
    oats: function () { return B(pr(16, 15, 32, 45, 6), "#E9D1A6", "#CDAF7C") + B(pr(14, 8, 36, 9, 4), "#C08552", "#955F35") + P(pe(25, 26, 3, 2), "#F8EBD2") + P(pe(33, 24, 3, 2), "#F8EBD2") + P(pe(40, 27, 3, 2), "#F8EBD2") + F(32, 42, 8, 0); },
    flour: function () { return B("M14 18L18 10H46L50 18V54Q50 59 45 59H19Q14 59 14 54Z", "#FFFDF7", "#E9E1D2") + L("M14 18H50", INK, 2.5) + L("M32 22V31M29 25l3 2l3-2M29 28l3 2l3-2", "#E0B44F", 2) + F(32, 42, 8, 0); },
    sugar: function () { return B("M14 34V24H26V34Z", "#FFFFFF", "#E6E0D6") + B("M26 34V20H39V34Z", "#FFFFFF", "#E6E0D6") + B("M39 34V25H50V34Z", "#FFFFFF", "#E6E0D6") + B("M7 34H57C57 49 46 60 32 60C18 60 7 49 7 34Z", "#9AD0F0", "#6AAED6") + F(32, 43, 8, 0); },
    oil: function () { return B("M27 12H37V20C37 22 46 26 46 34V54Q46 59 41 59H23Q18 59 18 54V34C18 26 27 22 27 20Z", "#F5D45A", "#E2B32E") + B(pr(25, 4, 14, 9, 3), LEAF, LEAF_D) + H("M23 36V42") + F(32, 44, 7, 0); },
    jam: function () { return B(pr(14, 20, 36, 40, 8), "#E04A6A", "#B82F50") + B(pr(12, 10, 40, 12, 4), "#F7A9BF", "#E2829E") + P(pr(16, 30, 32, 22, 5), "#FFF3DF") + F(32, 40, 7, 0); },
    ketchup: function () { return B("M26 14V8Q26 5 29 5H35Q38 5 38 8V14Z", "#FFF3DF", "#E8D3B4") + B("M18 22C18 16 22 14 26 14H38C42 14 46 16 46 22V54Q46 59 41 59H23Q18 59 18 54Z", "#E8463C", "#C22D25") + H("M23 24V31") + F(32, 38, 7, 1); },
    coffee: function () { return L("M24 12Q20 8 24 4M34 12Q30 8 34 4", "#C9B8A6", 2.5) + L("M46 26C58 26 58 44 46 44", INK, 9) + L("M46 26C58 26 58 44 46 44", "#FFFFFF", 4) + B("M12 18H46V48Q46 56 38 56H20Q12 56 12 48Z", "#FFFFFF", "#E7E0D5") + P(pe(29, 19, 15, 3), "#8A5A3C") + F(29, 36, 8, 0); },
    tea: function () { return L("M32 16V10", INK, 2) + B(pr(26, 3, 12, 8, 2), LEAF, LEAF_D) + B("M18 22L22 16H42L46 22V54Q46 58 42 58H22Q18 58 18 54Z", "#E9C890", "#CFA866") + F(32, 38, 7, 0); },
    chocolate: function () { return B(pr(12, 6, 40, 30, 5), "#7A4A32", "#5E3424") + L("M12 18H52M25 6V30M39 6V30", "#5E3424", 2.5) + B("M10 30H54V54Q54 60 48 60H16Q10 60 10 54Z", "#F0604F", "#CB3D34") + F(32, 44, 8, 0); },
    biscuits: function () { return B(pc(32, 33, 25), "#E6B26E", "#C98F48") + P(pe(20, 20, 3, 2.4), "#6B4026") + P(pe(42, 18, 3, 2.4), "#6B4026") + P(pe(32, 13, 2.6, 2), "#6B4026") + P(pe(14, 33, 2.6, 2.2), "#6B4026") + P(pe(51, 33, 2.6, 2.2), "#6B4026") + P(pe(24, 52, 3, 2.4), "#6B4026") + P(pe(42, 50, 3, 2.4), "#6B4026") + F(32, 36, 8, 0); },
    crisps: function () { return B("M14 10Q32 14 50 10L48 32L50 54Q32 58 14 54L16 32Z", "#F7C93C", "#E3A51E") + L("M16 15Q32 18 48 15M16 50Q32 53 48 50", "#E3A51E", 2) + F(32, 33, 8, 1); },
    noodles: function () { return L("M38 4L48 22", INK, 5) + L("M38 4L48 22", "#E9B26B", 2.5) + B("M12 24C12 16 20 12 32 12C44 12 52 16 52 24Z", "#F9DB7E", "#E8BB4F") + L("M18 20q3-3 6 0t6 0t6 0t6 0", "#E0A93E", 2) + B("M14 24H50L46 56Q45.5 60 41 60H23Q18.5 60 18 56Z", "#FFFFFF", "#E8DFD4") + F(32, 40, 8, 1); },
    pizza: function () { return B("M32 60L6 14Q32 2 58 14Z", "#FFD26A", "#F0B03C") + B("M6 14Q32 2 58 14L54 22Q32 12 10 22Z", "#E3A050", "#C47F33") + P(pc(20, 25, 4), "#E0503F") + P(pc(44, 25, 4), "#E0503F") + P(pc(32, 50, 3.5), "#E0503F") + F(32, 34, 5, 0); },
    water: function () { return B("M26 10H38V16C38 18 46 22 46 30V54Q46 59 41 59H23Q18 59 18 54V30C18 22 26 18 26 16Z", "#BFE6FA", "#94CFEE") + B(pr(25, 4, 14, 8, 3), "#5AA0D8", "#3F7FB8") + L("M22 53q5-3 10 0t10 0", "#94CFEE", 2) + H("M23 28V34") + F(32, 40, 7, 0); },

    /* ---- Cookware: appliances and pans for My Inventory ---- */
    oven: function () { return B(pr(8, 7, 48, 52, 6), "#EDE8DF", "#CFC6B8") + O(17, 15, 2.6, INK) + O(26, 15, 2.6, INK) + L("M38 15H48", INK, 3) + L("M18 24H46", INK, 3) + B(pr(14, 28, 36, 25, 4), "#F7B955", "#E2953A") + F(32, 38, 6, 0); },
    hob: function () { return '<ellipse cx="20" cy="22" rx="10" ry="4" fill="#5C5652" stroke="' + INK + '" stroke-width="3"/><ellipse cx="44" cy="22" rx="10" ry="4" fill="#5C5652" stroke="' + INK + '" stroke-width="3"/>' + L("M14 22Q20 25 26 22M38 22Q44 25 50 22", "#F0604F", 2) + B(pr(6, 26, 52, 28, 6), "#EDE8DF", "#CFC6B8") + F(32, 38, 7, 0); },
    microwave: function () { return B(pr(4, 14, 56, 38, 6), "#EDE8DF", "#CFC6B8") + B(pr(9, 19, 34, 28, 4), "#BFE0F5", "#94C4E4") + O(51, 25, 2.4, INK) + O(51, 33, 2.4, INK) + O(51, 41, 2.4, INK) + F(26, 32, 6, 0); },
    "air fryer": function () { return B("M14 20C14 12 20 8 32 8C44 8 50 12 50 20V52Q50 58 44 58H20Q14 58 14 52Z", "#F2EFEA", "#D6CFC4") + O(32, 15, 2.6, "#F0604F") + L("M14 39H50", INK, 3) + P(pr(26, 45, 12, 5, 2.5), INK) + F(32, 27, 7, 0); },
    toaster: function () { return B(pr(18, 8, 12, 16, 3), "#E9B26B", "#CF8F47") + B(pr(34, 8, 12, 16, 3), "#E9B26B", "#CF8F47") + B("M8 30Q8 18 20 18H44Q56 18 56 30V50Q56 56 50 56H14Q8 56 8 50Z", "#E3E7EA", "#BCC3C9") + H("M13 30V38") + F(32, 38, 8, 0); },
    kettle: function () { return L("M48 22C60 22 60 46 50 48", INK, 8) + L("M48 22C60 22 60 46 50 48", "#6AAED6", 3.5) + B("M15 30L4 23L6 31L14 42Z", "#9AD0F0", "#6AAED6") + B("M16 22C16 16 22 14 32 14C42 14 48 16 48 22L52 54Q52 58 48 58H16Q12 58 12 54Z", "#9AD0F0", "#6AAED6") + B(pr(27, 8, 10, 7, 3), "#EDE8DF", "#CFC6B8") + F(32, 38, 8, 0); },
    blender: function () { return B("M18 9H46L42 40H22Z", "#E7F3FB", "#BFE0F5") + B(pr(16, 4, 32, 7, 3), "#5AA0D8", "#3F7FB8") + B(pr(15, 40, 34, 18, 5), "#5AA0D8", "#3F7FB8") + O(26, 49, 2.4, "#FFFFFF") + O(38, 49, 2.4, "#FFFFFF") + F(32, 24, 6, 0); },
    "slow cooker": function () { return L("M8 37H3M56 37H61", INK, 4) + B("M8 28H56V48Q56 58 46 58H18Q8 58 8 48Z", "#E8665C", "#C2463F") + B("M10 29C10 18 54 18 54 29Z", "#BFE0F5", "#94C4E4") + P(pr(28, 13, 8, 6, 3), INK) + F(32, 42, 8, 0); },
    "rice cooker": function () { return B("M10 26C10 18 18 14 32 14C46 14 54 18 54 26V50Q54 58 46 58H18Q10 58 10 50Z", "#FFFFFF", "#E7E0D5") + L("M10 28H54", INK, 2.5) + P(pr(27, 31, 10, 5, 2.5), "#F0604F") + F(32, 44, 8, 0); },
    "frying pan": function () { return L("M44 26L60 10", INK, 9) + L("M44 26L60 10", "#C08552", 4.5) + B(pc(28, 36, 22), "#E2A86C", "#C0844A") + P(pc(28, 36, 16), "#F0C28E") + F(28, 36, 7, 0); },
    saucepan: function () { return L("M22 16Q18 12 22 8M34 16Q30 12 34 8", "#C9B8A6", 2.5) + L("M50 30H61", INK, 8) + L("M50 30H60", "#C08552", 3.5) + B("M8 22H52V48Q52 58 42 58H18Q8 58 8 48Z", "#DADDE0", "#B7BCC2") + L("M5 22H55", INK, 4) + F(30, 38, 8, 0); },
    "baking tray": function () { return B("M4 30L12 22H52L60 30V44Q60 48 56 48H8Q4 48 4 44Z", "#DADDE0", "#B7BCC2") + P(pe(20, 26, 5, 2.2), "#E6B26E") + P(pe(32, 26, 5, 2.2), "#E6B26E") + P(pe(44, 26, 5, 2.2), "#E6B26E") + L("M4 30H60", INK, 2.5) + F(32, 38, 6, 0); },

    settings: function () { var d = "", i, a, pts = []; for (i = 0; i < 8; i++) { a = i * Math.PI / 4; [[-0.36, 20], [-0.2, 27], [0.2, 27], [0.36, 20]].forEach(function (q) { pts.push((32 + q[1] * Math.cos(a + q[0])).toFixed(1) + " " + (32 + q[1] * Math.sin(a + q[0])).toFixed(1)); }); } d = "M" + pts.join("L") + "Z"; return B(d, "#D9C3A5", "#B89A72") + OO(32, 32, 8, "#FBF6EF"); },
    bin: function () { return B("M14 21H50L46 55Q45.500 59 41 59H23Q18.500 59 18 55Z", "#CFC8BB", "#A99F90") + B("M24 13Q24 7 30 7H34Q40 7 40 13", "none", "none") + B("M10 16Q10 13 13 13H51Q54 13 54 16V19Q54 22 51 22H13Q10 22 10 19Z", "#E0DACE", "#BDB3A4") + L("M26 30L27 50M38 30L37 50M32 30V50", "#8F8576", 2.5); },
    receipt: function () { return B("M13 6H51V58L44.700 53L38.300 58L32 53L25.700 58L19.300 53L13 58Z", "#FFFFFF", "#E7E0D5") + L("M21 16H43M21 25H43M21 34H35", "#C08552", 3) + L("M38 43H43", "#F0604F", 3.5); },
    cart: function () { return L("M5 10H13L20 42H51", INK, 4) + B("M15 18H58L51 37H19Z", "#9AD0F0", "#6AAED6") + L("M28 22V33M38 22V33M48 22V33", "#fff", 2.2) + OO(24, 51, 5.5, "#FFDF5E") + OO(46, 51, 5.5, "#FFDF5E"); },
    camera: function () { return B("M22 18L26 9H38L42 18Z", "#A98460", "#8A6642") + B("M6 24Q6 17 13 17H51Q58 17 58 24V48Q58 55 51 55H13Q6 55 6 48Z", "#D9B48A", "#B98F62") + OO(32, 36, 13, "#6AAED6") + O(32, 36, 6, INK) + O(35, 33, 2.4, "#fff") + O(50, 25, 2.6, "#F0604F"); },
    cooking: function () { return L("M46 26L60 11", INK, 10) + L("M46 26L60 11", "#C08552", 4.5) + B("M50 34A22 22 0 1 1 6 34A22 22 0 1 1 50 34Z", "#5C5652", "#46413E") + P("M16 34C12 26 22 20 28 24C36 20 44 30 39 37C40 45 28 48 24 43C17 44 13 40 16 34Z", "#FFFFFF") + O(28, 33, 6.5, "#FFC43C") + O(26, 31, 1.8, "#fff"); },
    list: function () { return B("M12 13Q12 8 17 8H47Q52 8 52 13V54Q52 59 47 59H17Q12 59 12 54Z", "#FFF8E9", "#E9D9BE") + P("M14 10H50V17H14Z", "#F7A9BF") + L("M21 27H43M21 37H43M21 47H34", "#C08552", 3) + L("M12 17H52", INK, 2.5); },
    kitchen: function () { return B("M14 28H50V55Q50 59 46 59H18Q14 59 14 55Z", "#FFF3DF", "#E8D3B4") + B("M5 31L32 7L59 31Q60 35 55 34H9Q4 35 5 31Z", "#E0735F", "#BC5243") + B("M26 41Q26 38 29 38H35Q38 38 38 41V59H26Z", "#C08552", "#955F35") + O(34, 49, 1.5, INK); },
    done: function () { return B("M6 18Q6 6 18 6H46Q58 6 58 18V46Q58 58 46 58H18Q6 58 6 46Z", "#7CC95A", "#57A43D") + L("M18 33L28 43L46 21", INK, 10) + L("M18 33L28 43L46 21", "#fff", 5.5); },
    back: function () { return B("M31 9L8 32L31 55V43H52Q57 43 57 38V26Q57 21 52 21H31Z", "#E9B26B", "#C08552") + H("M38 28H50"); },
    heart: function () { return B("M32 56C14 44 6 34 6 23C6 14 13 8 21 8C26 8 30 11 32 15C34 11 38 8 43 8C51 8 58 14 58 23C58 34 50 44 32 56Z", "#F0604F", "#C94A3B") + H("M15 19Q13 23 14 27"); },
    heartline: function () { return B("M32 56C14 44 6 34 6 23C6 14 13 8 21 8C26 8 30 11 32 15C34 11 38 8 43 8C51 8 58 14 58 23C58 34 50 44 32 56Z", "#FBF6EF", "#EADBC7"); },
    video: function () { return B(pr(15, 4, 34, 56, 8), "#5C5652", "#46413E") + P(pr(20, 10, 24, 40, 4), "#9AD0F0") + B("M27 21L41 30L27 39Z", "#FFFFFF", "#E6DDD2") + O(32, 54, 2, "#EADBC7"); },
    /* Macros: a protein / carbs / fat chart. Fridge: for "keep it in the fridge". Tub: a happy meal prep tub, full of food */
    macros: function () { return B(pc(32, 33, 25), "#FBF6EF", "#EADBC7") + P("M32 33L32 8A25 25 0 0 1 53.65 45.5Z", "#F0604F") + P("M32 33L53.65 45.5A25 25 0 0 1 10.35 45.5Z", "#FFDF5E") + P("M32 33L10.35 45.5A25 25 0 0 1 32 8Z", "#7CC95A") + L("M32 33V8M32 33L53.65 45.5M32 33L10.35 45.5", INK, 2.5) + '<circle cx="32" cy="33" r="25" fill="none" stroke="' + INK + '" stroke-width="3.5"/>' + OO(32, 33, 10, "#FBF6EF"); },
    fridge: function () { return B(pr(14, 4, 36, 56, 7), "#FFFFFF", "#DCE9F2") + L("M14 25H50", INK, 3) + L("M21 12V18M21 32V44", INK, 3.5) + H("M43 31V38"); },
    timer: function () { return B(pr(26, 3, 12, 8, 3), "#F0604F", "#C94A3B") + L("M47 15L52 10", INK, 4.5) + B(pc(32, 37, 23), "#FBF6EF", "#EADBC7") + L("M32 37V22", INK, 4) + L("M32 37L41 42", INK, 3.5) + O(32, 37, 3, INK); },
    plate: function () { return B(pe(32, 36, 28, 15), "#FBF6EF", "#EADBC7") + L(pe(32, 35, 17, 8), "#EADBC7", 3) + H("M14 32Q16 28 22 26"); },
    tub: function () { return B("M11 27C11 17 21 12 32 13C43 12 53 17 53 27Z", "#F9DB7E", "#E8BB4F") + O(22, 20, 3.2, LEAF) + O(31, 17, 3, "#F0604F") + O(41, 20, 3.2, LEAF) + O(36, 23, 2.4, "#F0604F") + B("M7 27H57L53 54Q52 59 47 59H17Q12 59 11 54Z", "#E7F3FB", "#BFE0F5") + L("M5 27H59", INK, 4) + H("M15 34V41") + F(32, 42, 8, 0); },
    /* Search: a magnifying glass. Headset: AR glasses. Scales: a kitchen scale (Cook with AR measuring) */
    search: function () { return L("M40 40L56 56", INK, 11) + L("M40 40L56 56", "#C08552", 5.5) + B(pc(27, 27, 20), "#E9B26B", "#C08552") + P(pc(27, 27, 13), "#E7F3FB") + H("M19 24Q20 19 25 17"); },
    headset: function () { return L("M10 26Q8 14 20 13M54 26Q56 14 44 13", INK, 4) + B("M6 28Q6 20 14 20H50Q58 20 58 28V40Q58 48 50 48H40Q36 48 34 44Q32 40 30 44Q28 48 24 48H14Q6 48 6 40Z", "#5C5652", "#46413E") + P(pr(11, 25, 18, 16, 6), "#9AD0F0") + P(pr(35, 25, 18, 16, 6), "#9AD0F0") + H("M15 30V35M39 30V35"); },
    scales: function () { return B("M8 24H56Q55 34 45 35H19Q9 34 8 24Z", "#E9B26B", "#C08552") + L("M32 35V40", INK, 4) + B(pr(8, 40, 48, 19, 6), "#FBF6EF", "#EADBC7") + P(pr(20, 45, 24, 9, 3), "#9AD0F0") + L("M25 49.5H39", "#46413E", 2.5); },
    freezer: function () { return B("M8 24L32 11L56 24L32 37Z", "#E7F6FF", "#C9E8FB") + B("M8 24L32 37V59L8 46Z", "#BFE3F8", "#9CCFEE") + B("M56 24L32 37V59L56 46Z", "#A8D8F4", "#7FBEE4") + H("M14 31V37"); }
  };
  function foodSvg(name) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">' + ART[name]() + "</svg>"; }

  /* ---- Emoji source: the one place to change the artwork ---- */
  var artUrls = {};
  var emojiSource = function (code) {
    if (!artUrls[code]) artUrls[code] = "data:image/svg+xml," + encodeURIComponent(foodSvg(CODE_NAMES[code]));
    return artUrls[code];
  };
  function setEmojiSource(fn) { emojiSource = fn; }
  function emojiUrl(code) { return emojiSource(code); }

  var EMOJI_GROUPS = {
    Fridge: { milk: "1f95b", eggs: "1f95a", cheese: "1f9c0", butter: "1f9c8", chicken: "1f357", steak: "1f969", bacon: "1f953", fish: "1f41f", yoghurt: "1f963", juice: "1f9c3", tomato: "1f345", pepper: "1fad1", broccoli: "1f966", lettuce: "1f96c", cucumber: "1f952", mushroom: "1f344", carrot: "1f955", lemon: "1f34b", grapes: "1f347", strawberry: "1f353", cherries: "1f352", blueberries: "1fad0", kiwi: "1f95d", lime: "pp-lime", corn: "1f33d", chilli: "1f336", aubergine: "1f346", peas: "1fadb", spinach: "pp-spinach", cauliflower: "pp-cauliflower", celery: "pp-celery", courgette: "pp-courgette", beetroot: "pp-beetroot", radish: "pp-radish", ginger: "1fada", herbs: "1f33f", cabbage: "pp-cabbage", sausages: "pp-sausages", ham: "1f356", mince: "pp-mince", prawns: "1f364", salmon: "pp-salmon", tofu: "pp-tofu", cream: "pp-cream", "ice cream": "1f368", pizza: "1f355" },
    Cupboard: { bread: "1f35e", rice: "1f35a", pasta: "1f35d", tins: "1f96b", honey: "1f36f", salt: "1f9c2", onion: "1f9c5", garlic: "1f9c4", potato: "1f954", apple: "1f34e", banana: "1f34c", avocado: "1f951", orange: "1f34a", pear: "1f350", peach: "1f351", pineapple: "1f34d", watermelon: "1f349", mango: "1f96d", coconut: "1f965", "sweet potato": "1f360", beans: "1fad8", croissant: "1f950", bagel: "1f96f", cereal: "pp-cereal", oats: "pp-oats", flour: "pp-flour", sugar: "pp-sugar", oil: "pp-oil", jam: "pp-jam", ketchup: "pp-ketchup", coffee: "2615", tea: "pp-tea", chocolate: "1f36b", biscuits: "1f36a", crisps: "pp-crisps", noodles: "1f35c", water: "pp-water" },
    Cookware: { oven: "pp-oven", hob: "pp-hob", microwave: "pp-microwave", "air fryer": "pp-air-fryer", toaster: "pp-toaster", kettle: "pp-kettle", blender: "pp-blender", "slow cooker": "pp-slow-cooker", "rice cooker": "pp-rice-cooker", "frying pan": "pp-frying-pan", saucepan: "pp-saucepan", "baking tray": "pp-baking-tray" },
    Interface: { settings: "2699-fe0f", bin: "1f5d1-fe0f", receipt: "1f9fe", cart: "1f6d2", camera: "1f4f7", cooking: "1f373", list: "1f4dd", kitchen: "1f3e0", done: "2705", back: "2b05-fe0f", freezer: "1f9ca", heart: "pp-heart", heartline: "pp-heart-line", video: "pp-video", macros: "pp-macros", fridge: "pp-fridge", tub: "pp-tub", timer: "pp-timer", plate: "pp-plate-icon", search: "pp-search", headset: "pp-headset", scales: "pp-scales" }
  };
  var EMOJI = {}, CODE_NAMES = {};
  Object.keys(EMOJI_GROUPS).forEach(function (g) { Object.assign(EMOJI, EMOJI_GROUPS[g]); });
  Object.keys(EMOJI).forEach(function (n) { CODE_NAMES[EMOJI[n]] = n; });

function Emoji(p) {
    var size = p.size || 36;
    return h("img", {
      className: cx("pp-emoji", p.className),
      src: emojiUrl(p.code || EMOJI[p.name]),
      alt: p.alt !== undefined ? p.alt : (p.name || ""),
      width: size, height: size, draggable: false
    });
  }

  /* ---- Fit to one line: any .pp-fit element keeps its text on one line and shrinks it to fit ---- */
  function fitMinScale() {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fit-min-scale"));
    return v > 0 && v <= 1 ? v : 0.5;
  }
  function stopsWalk(cs) { return cs.position === "absolute" || cs.position === "fixed" || cs.overflowX !== "visible"; }
  /* Share of the element's width that does not fit: in itself, or in the nearest ancestors that hold it */
  function overflowShare(el) {
    var worst = 0;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) worst = 1 - el.clientWidth / el.scrollWidth;
    var r = el.getBoundingClientRect();
    if (!r.width) return worst;
    var node = el, depth = 0;
    while (node.parentElement && depth < 12 && !stopsWalk(getComputedStyle(node))) {
      node = node.parentElement; depth++;
      var s = getComputedStyle(node);
      /* Wrappers with no box of their own (display: contents) hold nothing to measure against */
      if (s.display === "contents" || !node.getClientRects().length) continue;
      var a = node.getBoundingClientRect(), k = node.offsetWidth ? a.width / node.offsetWidth : 1;
      var left = a.left + (parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft)) * k;
      var right = a.right - (parseFloat(s.borderRightWidth) + parseFloat(s.paddingRight)) * k;
      var over = Math.max(0, left - r.left) + Math.max(0, r.right - right);
      if (over > 1) worst = Math.max(worst, over / r.width);
    }
    return worst;
  }
  function shrink(el, k, minK) {
    for (var i = 0; i < 6; i++) {
      var over = overflowShare(el);
      if (over <= 0.002 || k <= minK) break;
      k = Math.max(minK, k * (1 - over) * 0.99);
      el.style.fontSize = (el.__ppFitBase * k).toFixed(2) + "px";
    }
    return overflowShare(el) > 0.002;
  }
  /* Title pills that still don't fit at the smallest size wrap onto two lines (.is-wrapped) instead of running over the buttons beside them */
  var WRAP_K = 0.72;
  function fitOne(el, minK) {
    if (el.__ppFitSet === undefined || el.style.fontSize !== el.__ppFitSet) {
      el.__ppFitOrig = el.style.fontSize;
      el.classList.remove("is-wrapped");
      el.style.fontSize = el.__ppFitOrig;
      el.__ppFitBase = parseFloat(getComputedStyle(el).fontSize) || 16;
    }
    el.classList.remove("is-wrapped");
    el.style.fontSize = el.__ppFitOrig;
    if (shrink(el, 1, minK) && el.classList.contains("pp-title")) {
      el.classList.add("is-wrapped");
      el.style.fontSize = (el.__ppFitBase * WRAP_K).toFixed(2) + "px";
      shrink(el, WRAP_K, minK);
    }
    el.__ppFitSet = el.style.fontSize;
  }
  var fitQueued = false, fitObserver = null;
  function fitAll() {
    fitQueued = false;
    var minK = fitMinScale(), els = document.querySelectorAll(".pp-fit");
    for (var i = 0; i < els.length; i++) if (els[i].getClientRects().length) fitOne(els[i], minK);
    if (fitObserver) fitObserver.takeRecords();
  }
  function queueFit() { if (!fitQueued) { fitQueued = true; window.requestAnimationFrame(fitAll); } }
  function startFit() {
    if (fitObserver || typeof MutationObserver === "undefined") return;
    fitObserver = new MutationObserver(queueFit);
    fitObserver.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style", "class"] });
    if (window.ResizeObserver) new ResizeObserver(queueFit).observe(document.documentElement);
    window.addEventListener("resize", queueFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueFit);
    queueFit();
  }
  startFit();

  /* ---- Tap away: every popup closes when you tap anywhere outside it ----
     Rule: mark a popup's outer element with data-pp-popup and its close control with data-pp-dismiss.
     A press anywhere outside the popup presses that close control, so each popup keeps its own close logic.
     Popups with no visible close button still need one: use a visually hidden button with data-pp-dismiss. */
  function startTapAway() {
    if (window.__ppTapAway) return; window.__ppTapAway = true;
    document.addEventListener("pointerdown", function (e) {
      var pops = document.querySelectorAll("[data-pp-popup]");
      for (var i = 0; i < pops.length; i++) {
        if (pops[i].contains(e.target)) continue;
        var btn = pops[i].querySelector("[data-pp-dismiss]");
        if (btn) btn.click();
      }
    }, true);
  }
  startTapAway();

  /* ---- Controls ---- */
  function PrimaryButton(p) {
    return h("button", Object.assign({ type: "button" }, omit(p, ["pressed", "className", "children"]), {
      className: cx("pp-button pp-press pp-shine pp-fit button-label", p.pressed && "is-pressed", p.className)
    }), p.children);
  }

  function TitlePill(p) {
    return h("div", { className: "pp-title-row" }, h("h1", { className: cx("pp-title pp-shine pp-fit title", p.className) }, p.children));
  }

  function BackButton(p) {
    return h("button", Object.assign({ type: "button", "aria-label": "Back" }, omit(p, ["pressed", "className"]), {
      className: cx("pp-back pp-press pp-shine", p.pressed && "is-pressed", p.className)
    }), h(Emoji, { name: "back", size: 24, alt: "" }));
  }

  function Panel(p) {
    return h("section", { className: cx("pp-panel pp-shine", p.className) },
      p.heading ? h("h2", { className: "pp-panel-heading section-heading" }, p.heading) : null,
      p.children);
  }

  function NameLabel(p) {
    return h("span", { className: cx("pp-bubble pp-fit caption", p.direction === "up" && "is-up", p.className) }, p.children);
  }

  function EmojiTile(p) {
    var label = p.label || p.name;
    var state = p.state || "default";
    var selected = state === "selected";
    var off = state === "going-off" || p.goingOff;
    var count = p.count > 1 ? p.count : 0;
    return h("button", Object.assign({ type: "button", "aria-pressed": selected, "aria-label": label + (count ? ", " + count + " of them" : "") + (off ? ", going off" : "") }, omit(p, ["name", "code", "label", "state", "goingOff", "size", "dropping", "className", "count"]), {
      className: cx("pp-tile", selected && "is-selected", off && "is-going-off", state === "dragging" && "is-dragging", p.dropping && "is-dropping", p.className)
    }),
      h(Emoji, { name: p.name, code: p.code, size: p.size || 36, alt: "" }),
      selected ? h("span", { className: "pp-tile-label" }, h(NameLabel, null, label)) : null,
      selected ? h(Emoji, { name: "done", size: 20, alt: "", className: "pp-tile-check" }) : null,
      off ? h("span", { className: "pp-tile-warning caption", "aria-hidden": true }, "!") : null,
      count ? h("span", { className: "pp-tile-count caption", "aria-hidden": true }, "\u00d7" + count) : null
    );
  }

  function ListRow(p) {
    var inputProps = omit(p, ["emoji", "code", "children", "className", "qty", "onMore", "onLess", "qtyLabel", "tag", "onTag", "tagLabel"]);
    var tap = function (fn) { return function (e) { e.preventDefault(); e.stopPropagation(); if (fn) fn(); }; };
    /* Optional quantity: pass qty with onMore and onLess to show a stepper before the tick box */
    var step = p.qty != null ? h("span", { className: "pp-qty", role: "group", "aria-label": p.qtyLabel || "How many" },
      h("button", { type: "button", className: "pp-step-btn", "aria-label": "One fewer", disabled: p.qty <= 1, onClick: tap(p.onLess) }, "\u2212"),
      h("span", { className: "pp-step-val body", "aria-live": "polite" }, "\u00d7" + p.qty),
      h("button", { type: "button", className: "pp-step-btn", "aria-label": "One more", onClick: tap(p.onMore) }, "+")) : null;
    /* Optional tag: pass tag (short text) with onTag to show a small button after the name. The shopping list uses it for a food's macros */
    var tag = p.tag != null ? h("button", { type: "button", className: "pp-row-tag", "aria-label": p.tagLabel || p.tag, onClick: tap(p.onTag) }, p.tag) : null;
    /* The checkbox comes first: a label activates its FIRST control, so with the stepper's buttons ahead of it a tap pressed "−" instead of ticking */
    return h("label", { className: cx("pp-row", p.className) },
      h("input", Object.assign({ type: "checkbox" }, inputProps)),
      h(Emoji, { name: p.emoji, code: p.code, size: 32, alt: "" }),
      h("span", { className: "pp-row-name pp-fit body" }, p.children),
      tag,
      step,
      h("span", { className: "pp-check", "aria-hidden": true },
        h("svg", { viewBox: "0 0 18 18", fill: "none" },
          h("path", { d: "M3 9.8 7.2 14 15.2 4.2", stroke: "var(--brownie)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" })))
    );
  }

  /* Plate and Bin: where food is dragged to be eaten or thrown away (kitchen, fridge and cupboard).
     elRef is the page's ref, used to hit-test drops. tf squashes or grows it. Bin: lidTf and openOp open the lid as food comes near */
  function Plate(p) {
    return h("div", { ref: p.elRef, className: "pp-plate", role: "img", "aria-label": "Plate", style: { transform: p.tf } },
      h("span", { className: "pp-plate-rim" }), h("span", { className: "pp-plate-well" }));
  }
  function Bin(p) {
    return h("div", { ref: p.elRef, className: "pp-bin", role: "img", "aria-label": "Bin", style: { transform: p.tf } },
      h("span", { className: "pp-bin-body" }, h("span", null), h("span", null), h("span", null)),
      h("span", { className: "pp-bin-mouth", style: { opacity: p.openOp } }),
      h("span", { className: "pp-bin-lid", style: { transform: p.lidTf } }, h("span", { className: "pp-bin-handle" })));
  }
  /* PickBar: the foods picked to cook (tap one to unpick it) and the Cook button with the count (kitchen, fridge and cupboard) */
  function PickBar(p) {
    return h("div", { role: "group", "aria-label": p.label, className: "pp-pickbar" },
      h("div", { className: "pp-pickbar-icons" }, (p.icons || []).map(function (ic, i) {
        return h("button", { key: ic.name + i, type: "button", className: "pp-pickbar-icon", "aria-label": ic.aria, onClick: ic.rm }, h(Emoji, { name: ic.name, size: 30, alt: "" }));
      })),
      h("button", { type: "button", className: "pp-pickbar-cook", "aria-label": p.cookAria, onClick: p.onCook },
        h(Emoji, { name: "cooking", size: 26, alt: "" }), h("span", null, "Cook"), h("span", { className: "pp-badge" }, p.n)));
  }

  /* StepTimer: the cooking timer on a recipe step (Cook with phone, Cook with AR).
     state: idle, running, paused or done. time: "9:41". pct: how much is left, 0 to 100. mock: show the Mock pill (alerts with the app closed are faked) */
  function StepTimer(p) {
    var st = p.state || "idle";
    var btn = function (label, glyph, fn, go) { return h("button", { type: "button", className: cx("pp-timer-btn", go && "is-go"), "aria-label": label, onClick: fn }, glyph); };
    return h("div", { className: cx("pp-timer", "is-" + st), role: "timer", "aria-label": p.label },
      h(Emoji, { name: st === "done" ? "done" : "timer", size: 30, alt: "" }),
      h("div", { className: "pp-timer-main" },
        h("span", { className: "pp-timer-time", "aria-live": st === "done" ? "assertive" : "off" }, p.time),
        h("span", { className: "pp-timer-bar", "aria-hidden": true }, h("span", { style: { width: (p.pct == null ? 100 : p.pct) + "%" } }))),
      p.mock ? h("span", { className: "pp-mock" }, "Mock") : null,
      st === "idle" ? btn("Start the timer", "\u25B6\uFE0E", p.onStart, true) : null,
      st === "running" ? btn("Pause the timer", "\u275A\u275A", p.onPause) : null,
      st === "paused" ? btn("Resume the timer", "\u25B6\uFE0E", p.onResume, true) : null,
      st !== "idle" ? btn(st === "done" ? "Clear the timer" : "Cancel the timer", "\u2715", p.onCancel) : null);
  }

  function TextInput(p) {
    return h("input", Object.assign({ type: "text" }, omit(p, ["focused", "className"]), {
      className: cx("pp-input body", p.focused && "is-focus", p.className)
    }));
  }

  function RecipeCard(p) {
    return h("button", Object.assign({ type: "button" }, omit(p, ["name", "ingredients", "pressed", "className"]), {
      className: cx("pp-panel pp-press pp-shine pp-recipe", p.pressed && "is-pressed", p.className)
    }),
      h("span", { className: "pp-recipe-name pp-fit section-heading" }, p.name),
      h("span", { className: "pp-recipe-emojis" }, (p.ingredients || []).map(function (n) { return h(Emoji, { key: n, name: n, size: 24 }); }))
    );
  }

  function Shelf(p) {
    return h("div", { className: cx("pp-shelf", p.className) },
      h("div", { className: "pp-shelf-items" }, window.React.Children.toArray(p.children).slice(0, 5)),
      h("div", { className: "pp-plank" }));
  }

  /* ---- Design system page: every state of every token and component ---- */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); }
  function spec(label, node, tall) {
    return h("div", { className: cx("pp-spec", tall && "pp-spec-tall"), key: label }, h("div", { className: "pp-spec-label caption" }, label), node);
  }
  function reduced(node) { return h("div", { "data-motion": "reduced" }, node); }
  function tokenRow(name, node) { return h("div", { className: "pp-token-row", key: name }, h("span", { className: "pp-token-name caption" }, name), node); }
  function meta(t) { return h("span", { className: "pp-meta caption" }, t); }

  var COLOURS = [["milk", "Page background"], ["beige", "Buttons, title pills, panels, inputs"], ["beige-pressed", "Pressed, when reduced motion is on"], ["brownie", "All text, borders, raised bases"], ["coffee", "Secondary text, wood shading"], ["caramel", "Wood, shelves, accents. Never text"], ["tomato", "Going-off glow, warning badges"], ["highlight", "Bubbly highlight"]];
  var TYPE = [["wordmark", "PanPan", "Bold 56px"], ["title", "Fridge", "Bold 28px"], ["section-heading", "Key ingredients", "SemiBold 20px"], ["button-label", "Add food", "SemiBold 20px"], ["body", "Semi-skimmed milk", "Regular 16px"], ["caption", "Tomato", "Medium 13px, Coffee"]];

  function MotionLab() {
    var R = window.React;
    var lift = R.useState(false), drop = R.useState(false);
    return h("div", { className: "pp-section" },
      spec("Press and release: 90ms ease-out, then 220ms spring. Try it", h(PrimaryButton, null, "Press me")),
      spec("Going off: 1.6s loop", h("div", { className: "pp-motion-stage" }, h(EmojiTile, { name: "tomato", state: "going-off" }))),
      spec("Emoji drag: 120ms to 1.15. Press and hold", h("div", { className: "pp-motion-stage" },
        h(EmojiTile, { name: "cheese", state: lift[0] ? "dragging" : "default", onPointerDown: function () { lift[1](true); }, onPointerUp: function () { lift[1](false); }, onPointerLeave: function () { lift[1](false); } }))),
      spec("Drop in bin: 250ms shrink and fade. Tap the emoji", h("div", { className: "pp-motion-stage" },
        h(EmojiTile, { name: "banana", dropping: drop[0], onClick: function () { drop[1](true); setTimeout(function () { drop[1](false); }, 1000); } }),
        h(Emoji, { name: "bin", size: 40 })))
    );
  }

  function ReducedToggle() {
    var R = window.React;
    var on = R.useState(false);
    return h("label", { className: "pp-row" },
      h(Emoji, { name: "cooking", size: 32, alt: "" }),
      h("span", { className: "pp-row-name body" }, "Preview with reduced motion"),
      h("input", { type: "checkbox", checked: on[0], onChange: function (e) { on[1](e.target.checked); if (e.target.checked) document.documentElement.setAttribute("data-motion", "reduced"); else document.documentElement.removeAttribute("data-motion"); } }),
      h("span", { className: "pp-check", "aria-hidden": true }, h("svg", { viewBox: "0 0 18 18", fill: "none" }, h("path", { d: "M3 9.8 7.2 14 15.2 4.2", stroke: "var(--brownie)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" }))));
  }

  var STATES = {
    "Logo": function (o) {
      var logo = function (w) { return h("img", { className: "pp-logo", src: o.logoSrc, alt: "PanPan logo", style: { width: w } }); };
      return [
        spec("On Milk: main use", logo(240)),
        spec("On Beige", h(Panel, null, logo(160))),
        spec("With the wordmark", h("div", { className: "pp-logo-lockup" }, logo(160), h("div", { className: "wordmark" }, "PanPan"))),
        spec("Smallest size: 96px wide", logo(96))
      ];
    },
    "Colours": function () {
      return COLOURS.map(function (c) {
        return h("div", { className: "pp-swatch", key: c[0] },
          h("span", { className: "pp-swatch-chip", style: { background: c[0] === "highlight" ? "linear-gradient(var(--highlight), var(--highlight)), var(--caramel)" : "var(--" + c[0] + ")" } }),
          h("span", null, h("div", { className: "body" }, c[0]), h("div", null, meta(cssVar(c[0]) + ". " + c[1]))));
      });
    },
    "Typography": function () {
      return TYPE.map(function (t) {
        return h("div", { key: t[0] }, h("div", { className: t[0], style: { color: t[0] === "caption" ? "var(--coffee)" : "var(--brownie)" } }, t[1]), meta(t[0] + ". " + t[2]));
      }).concat([h("div", { key: "fit" }, meta("One line only: buttons, title pills, name labels, list rows and recipe names never wrap. Their text shrinks to fit, down to half size (--fit-min-scale)."))]);
    },
    "Spacing": function () {
      return ["space-4", "space-8", "space-12", "space-16", "space-24", "space-32", "screen-margin"].map(function (n) {
        return tokenRow(n + " " + cssVar(n), h("span", { className: "pp-space-bar", style: { width: "var(--" + n + ")" } }));
      });
    },
    "Corner radius": function () {
      return [h("div", { className: "pp-spec-row", key: "r" }, ["radius-pill", "radius-panel", "radius-tile"].map(function (n) {
        return h("div", { className: "pp-spec", key: n }, h("div", { className: "pp-shape-box", style: { borderRadius: "var(--" + n + ")" } }), meta(n + " " + cssVar(n)));
      }))];
    },
    "Borders": function () {
      return ["border-large", "border-small", "border-divider"].map(function (n) {
        return tokenRow(n + " " + cssVar(n), h("span", { style: { flex: 1, borderTop: "var(--" + n + ") solid var(--" + (n === "border-divider" ? "coffee" : "brownie") + ")" } }));
      });
    },
    "Sizes": function () {
      return ["tap-min", "button-min-height", "tile-size", "checkbox-size", "input-height", "base-offset", "highlight-height", "emoji-min", "emoji-md", "emoji-max", "emoji-small", "emoji-badge"].map(function (n) {
        return tokenRow(n, meta(cssVar(n)));
      });
    },
    "Depth": function () {
      return [
        spec("Raised base: shadow-base", h(Panel, null, h("div", { className: "body" }, "Solid Brownie, 5px down, no blur"))),
        spec("Bubbly highlight: highlight, 3px, inside top edge", h(TitlePill, null, "Shiny")),
        spec("Disabled: opacity-disabled " + cssVar("opacity-disabled"), h(PrimaryButton, { disabled: true }, "Disabled"))
      ];
    },
    "Motion": function () {
      return [h(ReducedToggle, { key: "t" }), h(MotionLab, { key: "m" }),
        h("div", { key: "tokens" }, ["duration-press", "duration-release", "duration-glow", "duration-lift", "duration-drop", "easing-out", "easing-spring", "easing-pulse", "scale-press", "scale-lift"].map(function (n) { return tokenRow(n, meta(cssVar(n))); }))];
    },
    "MotionLab": function () { return [h(MotionLab, { key: "m" })]; },
    "PrimaryButton": function () {
      return [
        spec("Default. Press it", h(PrimaryButton, null, "Add food")),
        spec("Pressed: dropped onto base", h(PrimaryButton, { pressed: true }, "Add food")),
        spec("Pressed, reduced motion: Beige Pressed", reduced(h(PrimaryButton, { pressed: true }, "Add food"))),
        spec("Disabled: 50% opacity, no base", h(PrimaryButton, { disabled: true }, "Add food"))
      ];
    },
    "TitlePill": function () { return [spec("Default. No press animation", h(TitlePill, null, "Fridge"))]; },
    "BackButton": function () {
      return [h("div", { className: "pp-spec-row", key: "b" },
        spec("Default", h(BackButton, null)),
        spec("Pressed", h(BackButton, { pressed: true })),
        spec("Pressed, reduced", reduced(h(BackButton, { pressed: true }))))];
    },
    "Panel": function () {
      var names = ["milk", "eggs", "butter", "bread", "onion"];
      return [
        spec("With section heading", h(Panel, { heading: "Key ingredients" }, h("div", { className: "pp-panel-emojis" }, names.map(function (n) { return h(Emoji, { key: n, name: n, size: 36 }); })))),
        spec("Without heading", h(Panel, null, h("div", { className: "pp-panel-emojis" }, ["rice", "honey", "salt"].map(function (n) { return h(Emoji, { key: n, name: n, size: 36 }); }))))
      ];
    },
    "EmojiTile": function () {
      return [h("div", { key: "t", className: "pp-spec pp-spec-tall" },
        h(Shelf, null,
          h(EmojiTile, { name: "carrot", key: 1 }),
          h(EmojiTile, { name: "tomato", state: "selected", label: "Tomato", key: 2 }),
          h(EmojiTile, { name: "lettuce", state: "going-off", key: 3 }),
          h(EmojiTile, { name: "cheese", state: "dragging", key: 4 })),
        h("div", { className: "pp-captions caption" }, h("span", null, "Default"), h("span", null, "Selected"), h("span", null, "Going off"), h("span", null, "Dragging")))];
    },
    "NameLabel": function () {
      return [h("div", { className: "pp-spec-row", key: "n" },
        spec("Pointing down", h(NameLabel, null, "Tomato")),
        spec("Pointing up", h("div", { style: { paddingTop: 6 } }, h(NameLabel, { direction: "up" }, "Cheese"))))];
    },
    "ListRow": function () {
      return [spec("Unticked, ticked, ticked. Tap to change", h("div", null,
        h(ListRow, { emoji: "milk", key: 1 }, "Milk"),
        h(ListRow, { emoji: "eggs", defaultChecked: true, key: 2 }, "Eggs"),
        h(ListRow, { emoji: "bread", defaultChecked: true, key: 3 }, "Bread")))];
    },
    "TextInput": function () {
      return [
        spec("Default: Coffee placeholder", h(TextInput, { placeholder: "Add a food" })),
        spec("Typing: Brownie text", h(TextInput, { defaultValue: "Bananas" })),
        spec("Focus: border thickens to 3px", h(TextInput, { focused: true, defaultValue: "Banan" }))
      ];
    },
    "RecipeCard": function () {
      var r = { name: "Cheesy omelette", ingredients: ["eggs", "cheese", "butter", "mushroom"] };
      return [
        spec("Default. Press it", h(RecipeCard, r)),
        spec("Pressed: dropped onto base", h(RecipeCard, Object.assign({ pressed: true }, r))),
        spec("Pressed, reduced motion", reduced(h(RecipeCard, Object.assign({ pressed: true }, r))))
      ];
    },
    "Shelf": function () {
      return [
        spec("Empty", h(Shelf, null)),
        spec("Partly stocked", h(Shelf, null, ["bread", "rice", "pasta"].map(function (n) { return h(EmojiTile, { name: n, key: n }); }))),
        spec("Full: 5 tiles at most", h(Shelf, null, ["milk", "eggs", "cheese", "butter", "juice"].map(function (n) { return h(EmojiTile, { name: n, key: n }); })))
      ];
    },
    "Emoji": function () {
      return [spec("Up close", h("div", { className: "pp-spec-row" }, ["tomato", "avocado", "cheese", "apple"].map(function (n) { return h(Emoji, { key: n, name: n, size: 64 }); })))].concat(Object.keys(EMOJI_GROUPS).map(function (g) {
        return spec(g, h("div", { className: "pp-emoji-grid" }, Object.keys(EMOJI_GROUPS[g]).map(function (n) {
          return h("div", { className: "pp-emoji-cell caption", key: n }, h(Emoji, { name: n, size: 36, alt: "" }), h("span", null, n), h("span", null, EMOJI_GROUPS[g][n]));
        })));
      }));
    },
    "Accessibility": function () {
      var rows = [["Brownie on Beige", "9.1:1"], ["Coffee on Beige", "5.0:1"], ["Caramel", "Never text"], ["Every tappable item", "44px+"], ["All motion", "Respects setting"]];
      return [h("table", { className: "pp-table body", key: "a" }, h("tbody", null, rows.map(function (r) { return h("tr", { key: r[0] }, h("td", null, r[0]), h("td", null, r[1])); })))];
    }
  };

  var TITLES = { PrimaryButton: "1. Primary button", TitlePill: "2. Title pill", BackButton: "3. Back button", Panel: "4. Panel", EmojiTile: "5. Emoji tile", NameLabel: "6. Name label bubble", ListRow: "7. List row with checkbox", TextInput: "8. Text input", RecipeCard: "9. Recipe card", Shelf: "10. Shelf" };

  function mountGallery(el, names, opts) {
    opts = opts || {};
    window.ReactDOM.createRoot(el).render(h("div", { className: cx("pp-gallery", opts.sheet && "is-sheet") }, names.map(function (n) {
      return h("section", { className: "pp-section", key: n },
        opts.sheet ? h("h2", { className: "pp-section-title section-heading" }, TITLES[n] || n) : null,
        STATES[n](opts));
    })));
  }

  window.PanPan = {
    PrimaryButton: PrimaryButton, TitlePill: TitlePill, BackButton: BackButton, Panel: Panel, EmojiTile: EmojiTile, NameLabel: NameLabel,
    ListRow: ListRow, TextInput: TextInput, RecipeCard: RecipeCard, Shelf: Shelf, Emoji: Emoji, Plate: Plate, Bin: Bin, PickBar: PickBar, StepTimer: StepTimer,
    EMOJI: EMOJI, EMOJI_GROUPS: EMOJI_GROUPS, setEmojiSource: setEmojiSource, emojiUrl: emojiUrl, foodSvg: foodSvg, mountGallery: mountGallery
  };
})();
