/* ==========================================================================
   Longshot — 25 Selectable Character Avatars (All Unlocked from the Start)
   Shared across: Profile badge, 5x5 Avatar Picker, 2D Archer & Share Poster.
   Pure SVG & Canvas 2D — zero external images, zero mascots, zero locks.
   ========================================================================== */

(() => {
  "use strict";

  const AVATARS = [
    { id: "ranger",    name: "Forest Ranger",    bg: ["#1F4E3D", "#4F9D75"], skin: "#E5B996", hair: "#4A2E1B", cloak: "#2F684E", accent: "#86D99A", scarf: "#C8603C", head: "hood" },
    { id: "dawn",      name: "Dawn Archer",      bg: ["#B8522E", "#F4B95E"], skin: "#C98D68", hair: "#2B1B14", cloak: "#7C3F2C", accent: "#FFD166", scarf: "#FF9F43", head: "headband" },
    { id: "nomad",     name: "Crimson Nomad",    bg: ["#6B1D24", "#C84B31"], skin: "#D9A37C", hair: "#1F1614", cloak: "#8C2D2E", accent: "#F4A261", scarf: "#E63946", head: "wrap" },
    { id: "cloud",     name: "Cloud Wanderer",   bg: ["#2E6E9E", "#88CBE6"], skin: "#F0C9A8", hair: "#5E432C", cloak: "#3D7BA6", accent: "#E0F7FF", scarf: "#72C5E8", head: "goggles" },
    { id: "shadow",    name: "Night Shadow",     bg: ["#141624", "#343B5C"], skin: "#C69D82", hair: "#11131C", cloak: "#23283D", accent: "#7E8BB8", scarf: "#4A557E", head: "hood" },
    { id: "ronin",     name: "Samurai Ronin",    bg: ["#4B2C20", "#C08552"], skin: "#EBC5A2", hair: "#1B1717", cloak: "#2D3142", accent: "#E6B86A", scarf: "#B93B3B", head: "kasa" },
    { id: "knight",    name: "Solar Knight",     bg: ["#5C4200", "#E8B948"], skin: "#E4B792", hair: "#5C3A21", cloak: "#8A6D22", accent: "#FFE17D", scarf: "#C84B31", head: "helm" },
    { id: "frost",     name: "Frost Scout",      bg: ["#1C4966", "#7CC7E8"], skin: "#F2D2BC", hair: "#DCE8F2", cloak: "#3B6B8C", accent: "#E8F9FF", scarf: "#6CB8E6", head: "furhood" },
    { id: "astronaut", name: "Star Astronaut",   bg: ["#0E1B3A", "#355C96"], skin: "#D9A886", hair: "#2B1E18", cloak: "#DCE4EE", accent: "#FFAE42", scarf: "#5DA9E9", head: "astronaut" },
    { id: "alchemist", name: "Amber Alchemist",  bg: ["#4A2F16", "#CC8B3C"], skin: "#BA815E", hair: "#2D1A12", cloak: "#6E4728", accent: "#F2C14E", scarf: "#4BA38A", head: "brassgoggles" },
    { id: "druid",     name: "Emerald Druid",    bg: ["#183C2E", "#52A36D"], skin: "#E8C0A0", hair: "#6E3F1E", cloak: "#2B5E42", accent: "#A3E635", scarf: "#76C893", head: "leafcrown" },
    { id: "mage",      name: "Plum Mage",        bg: ["#2E194C", "#8354B8"], skin: "#E6BF9E", hair: "#322040", cloak: "#4A2A73", accent: "#F2C94C", scarf: "#C084FC", head: "magehat" },
    { id: "pilot",     name: "Sky Pilot",        bg: ["#2B4563", "#7AA1BD"], skin: "#C89068", hair: "#3B2618", cloak: "#5B3E2B", accent: "#F4D35E", scarf: "#F4F1EA", head: "aviator" },
    { id: "corsair",   name: "Pirate Corsair",   bg: ["#1F3545", "#4D7B8A"], skin: "#AD7655", hair: "#1A1412", cloak: "#2B3A42", accent: "#FFD166", scarf: "#C13B3B", head: "bandana" },
    { id: "cyber",     name: "Cyber Runner",     bg: ["#190F2E", "#7B2CBF"], skin: "#EAC2A2", hair: "#191926", cloak: "#1F243B", accent: "#00F5D4", scarf: "#F15BB5", head: "visor" },
    { id: "pharaoh",   name: "Sun Pharaoh",      bg: ["#5E3D0B", "#E0A838"], skin: "#C48A5E", hair: "#14110F", cloak: "#EDE2C8", accent: "#FFD166", scarf: "#2A6F97", head: "nemes" },
    { id: "bard",      name: "Highland Bard",    bg: ["#2B4D3F", "#6B9F78"], skin: "#F2CBB0", hair: "#8C3B2B", cloak: "#3D6E52", accent: "#FF9B54", scarf: "#D97A32", head: "beret" },
    { id: "monk",      name: "Glacier Monk",     bg: ["#133C42", "#4BA8A8"], skin: "#D69E76", hair: "#2B221E", cloak: "#2C6B73", accent: "#9BF6FF", scarf: "#F4A261", head: "shawl" },
    { id: "forger",    name: "Volcano Forger",   bg: ["#3B1310", "#B8421F"], skin: "#8C5A3C", hair: "#1A1412", cloak: "#3D2B28", accent: "#FF8C3B", scarf: "#D9381E", head: "ironband" },
    { id: "lotus",     name: "Lotus Sentinel",   bg: ["#592045", "#D46A92"], skin: "#EDC4A4", hair: "#1E1926", cloak: "#7D355B", accent: "#FFD6E8", scarf: "#F4A261", head: "lotus" },
    { id: "falconer",  name: "Desert Falconer",  bg: ["#704724", "#D9A86C"], skin: "#B87E56", hair: "#241914", cloak: "#8C6239", accent: "#FFF1C1", scarf: "#C8603C", head: "turban" },
    { id: "diver",     name: "Deep Diver",       bg: ["#0D2B3E", "#2C7DA0"], skin: "#D9A682", hair: "#2A1F18", cloak: "#2C4251", accent: "#72EFDD", scarf: "#B57E43", head: "diver" },
    { id: "noble",     name: "Midnight Noble",   bg: ["#1D1433", "#4F2B6B"], skin: "#EBC3A4", hair: "#262030", cloak: "#381B4A", accent: "#E9C46A", scarf: "#9D4EDD", head: "collar" },
    { id: "valkyrie",  name: "Aurora Valkyrie",  bg: ["#142442", "#47B8A8"], skin: "#F2CCB0", hair: "#E5C17B", cloak: "#284B70", accent: "#72EFDD", scarf: "#E6F4F1", head: "circlet" },
    { id: "cosmic",    name: "Cosmic Traveler",  bg: ["#0E0921", "#6D28D9"], skin: "#D19E7C", hair: "#120D24", cloak: "#1E163B", accent: "#C084FC", scarf: "#38BDF8", head: "cosmichood" },
  ];

  const AVATAR_MAP = new Map(AVATARS.map((a) => [a.id, a]));

  function getAvatar(id) {
    return AVATAR_MAP.get(id) || AVATARS[0];
  }

  function headSvg(a) {
    switch (a.head) {
      case "hood":
        return `<path d="M10 34 C10 15 19 8 32 8 C45 8 54 15 54 34 L50 38 C49 23 43 17 32 17 C21 17 15 23 14 38 Z" fill="${a.cloak}"/>
                <path d="M12 29 C13 13 21 8 32 8 C43 8 51 13 52 29 C46 19 39 16 32 16 C25 16 18 19 12 29 Z" fill="${a.accent}" opacity="0.28"/>`;
      case "furhood":
        return `<path d="M10 35 C10 14 19 7 32 7 C45 7 54 14 54 35 Z" fill="${a.cloak}"/>
                <path d="M14 31 C14 18 22 14 32 14 C42 14 50 18 50 31" fill="none" stroke="${a.accent}" stroke-width="5" stroke-linecap="round"/>`;
      case "cosmichood":
        return `<path d="M10 35 C10 13 19 7 32 7 C45 7 54 13 54 35 L49 38 C48 22 42 16 32 16 C22 16 16 22 15 38 Z" fill="${a.cloak}" stroke="${a.accent}" stroke-width="1.5"/>
                <circle cx="20" cy="15" r="1.4" fill="#FFF"/><circle cx="44" cy="14" r="1.2" fill="#72EFDD"/><circle cx="32" cy="11" r="1.5" fill="#FDE047"/>`;
      case "headband":
        return `<path d="M19 28 C19 17 24 12 32 12 C40 12 45 17 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <rect x="17" y="21" width="30" height="5" rx="2.5" fill="${a.accent}"/>
                <path d="M46 23 L55 19 L53 26 Z" fill="${a.accent}"/>`;
      case "ironband":
        return `<path d="M19 28 C19 17 24 12 32 12 C40 12 45 17 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <rect x="17" y="20" width="30" height="6" rx="2" fill="#5B5F6B" stroke="#2B2E36" stroke-width="1"/>
                <circle cx="32" cy="23" r="2.2" fill="${a.accent}"/>`;
      case "wrap":
        return `<path d="M15 26 C16 14 23 10 32 10 C41 10 48 14 49 26 L46 29 C38 23 26 23 18 29 Z" fill="${a.scarf}"/>
                <path d="M19 32 L45 32 L44 41 Q32 45 20 41 Z" fill="${a.cloak}" opacity="0.92"/>`;
      case "goggles":
        return `<path d="M19 28 C19 16 24 12 32 12 C40 12 45 16 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <rect x="17" y="18" width="30" height="3.5" rx="1.5" fill="#3B2B20"/>
                <circle cx="25" cy="19.8" r="5" fill="${a.accent}" stroke="#3B2B20" stroke-width="2"/>
                <circle cx="39" cy="19.8" r="5" fill="${a.accent}" stroke="#3B2B20" stroke-width="2"/>`;
      case "brassgoggles":
        return `<path d="M19 28 C19 16 24 12 32 12 C40 12 45 16 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <rect x="17" y="18.5" width="30" height="4" rx="1.5" fill="#3E2718"/>
                <circle cx="25" cy="20.5" r="5.3" fill="#72EFDD" stroke="${a.accent}" stroke-width="2.4"/>
                <circle cx="39" cy="20.5" r="5.3" fill="#72EFDD" stroke="${a.accent}" stroke-width="2.4"/>`;
      case "kasa":
        return `<path d="M6 25 Q32 3 58 25 Q32 20 6 25 Z" fill="#D8B36A" stroke="#7A5622" stroke-width="1.6"/>
                <path d="M22 15 Q32 9 42 15" fill="none" stroke="#9C7130" stroke-width="1.5"/>`;
      case "helm":
        return `<path d="M16 32 C16 14 23 9 32 9 C41 9 48 14 48 32 L44 32 C44 24 39 21 32 21 C25 21 20 24 20 32 Z" fill="${a.accent}" stroke="#8C6200" stroke-width="1.5"/>
                <rect x="30" y="12" width="4" height="12" rx="2" fill="#FFF3B0"/>
                <path d="M28 9 L32 3 L36 9 Z" fill="${a.scarf}"/>`;
      case "astronaut":
        return `<circle cx="32" cy="28" r="19" fill="#EEF3F8" stroke="#A6B4C8" stroke-width="2"/>
                <rect x="18" y="19" width="28" height="16" rx="8" fill="#1E293B" stroke="${a.accent}" stroke-width="2"/>
                <path d="M22 23 Q26 21 31 22" fill="none" stroke="#FFD166" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>`;
      case "diver":
        return `<circle cx="32" cy="28" r="19" fill="#B57E43" stroke="#6B441C" stroke-width="2"/>
                <circle cx="32" cy="27" r="9.5" fill="#1D4E5F" stroke="#E0B06A" stroke-width="2.5"/>
                <circle cx="29" cy="24" r="2.2" fill="#A8F5FF" opacity="0.85"/>
                <rect x="29" y="10" width="6" height="4" rx="1.5" fill="#E0B06A"/>`;
      case "leafcrown":
        return `<path d="M19 28 C19 16 24 12 32 12 C40 12 45 16 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <path d="M17 22 Q24 14 32 19 Q40 14 47 22" fill="none" stroke="#52B788" stroke-width="3" stroke-linecap="round"/>
                <ellipse cx="22" cy="17" rx="5" ry="2.5" transform="rotate(-35 22 17)" fill="${a.accent}"/>
                <ellipse cx="42" cy="17" rx="5" ry="2.5" transform="rotate(35 42 17)" fill="${a.accent}"/>`;
      case "magehat":
        return `<path d="M18 24 L32 3 L46 24 Z" fill="${a.cloak}"/>
                <ellipse cx="32" cy="24" rx="22" ry="5.5" fill="${a.cloak}" stroke="${a.accent}" stroke-width="1.4"/>
                <polygon points="32,12 33.8,16 38,16.4 34.6,19 35.6,23 32,20.8 28.4,23 29.4,19 26,16.4 30.2,16" fill="${a.accent}"/>`;
      case "aviator":
        return `<path d="M17 31 C17 15 23 11 32 11 C41 11 47 15 47 31 L43 32 L43 22 C37 19 27 19 21 22 L21 32 Z" fill="#5F3B24"/>
                <rect x="20" y="16" width="10" height="7" rx="3.5" fill="#B9E6FF" stroke="#E0B06A" stroke-width="1.6"/>
                <rect x="34" y="16" width="10" height="7" rx="3.5" fill="#B9E6FF" stroke="#E0B06A" stroke-width="1.6"/>`;
      case "bandana":
        return `<path d="M18 26 C18 15 24 11 32 11 C40 11 46 15 46 26 L44 22 L20 22 Z" fill="${a.scarf}"/>
                <path d="M18 21 L46 21" stroke="${a.accent}" stroke-width="2" stroke-dasharray="3 3"/>
                <circle cx="17.5" cy="33" r="2.6" fill="none" stroke="${a.accent}" stroke-width="1.8"/>`;
      case "visor":
        return `<path d="M18 28 C18 15 24 11 32 11 C40 11 46 15 46 28 C42 20 37 18 32 18 C27 18 22 20 18 28 Z" fill="${a.hair}"/>
                <rect x="19" y="24" width="26" height="7" rx="3.5" fill="${a.accent}" stroke="#0F172A" stroke-width="1.5"/>
                <line x1="23" y1="26.5" x2="34" y2="26.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`;
      case "nemes":
        return `<path d="M14 40 L17 16 Q32 8 47 16 L50 40 L43 40 L43 22 L21 22 L21 40 Z" fill="${a.accent}"/>
                <path d="M16 26 L21 26 M43 26 L48 26 M15 32 L21 32 M43 32 L49 32 M15 19 L49 19" stroke="${a.scarf}" stroke-width="2.4"/>
                <circle cx="32" cy="14" r="2.6" fill="#FFD166" stroke="#8C4E00" stroke-width="1.2"/>`;
      case "beret":
        return `<ellipse cx="30" cy="17" rx="18" ry="8.5" transform="rotate(-12 30 17)" fill="${a.cloak}"/>
                <path d="M41 18 Q50 11 54 6 Q48 15 43 21 Z" fill="${a.accent}"/>
                <circle cx="29" cy="9" r="2" fill="${a.cloak}"/>`;
      case "shawl":
        return `<path d="M15 27 C16 14 23 9 32 9 C41 9 48 14 49 27 C43 20 38 18 32 18 C26 18 21 20 15 27 Z" fill="${a.cloak}"/>
                <path d="M16 21 Q32 14 48 21" fill="none" stroke="${a.accent}" stroke-width="2"/>`;
      case "lotus":
        return `<path d="M19 28 C19 16 24 12 32 12 C40 12 45 16 45 28 C41 21 36 19 32 19 C28 19 23 21 19 28 Z" fill="${a.hair}"/>
                <path d="M24 20 Q32 9 40 20 Z" fill="${a.accent}"/>
                <path d="M18 22 Q24 14 28 21 Z M46 22 Q40 14 36 21 Z" fill="#F4A3C4"/>`;
      case "turban":
        return `<ellipse cx="32" cy="17" rx="17" ry="11" fill="${a.accent}"/>
                <path d="M17 19 Q32 11 47 19 M19 13 Q32 22 45 13" fill="none" stroke="${a.cloak}" stroke-width="2"/>
                <circle cx="32" cy="15" r="3" fill="${a.scarf}"/>`;
      case "collar":
        return `<path d="M18 28 C18 15 24 11 32 11 C40 11 46 15 46 28 C42 20 37 18 32 18 C27 18 22 20 18 28 Z" fill="${a.hair}"/>
                <polygon points="14,34 23,46 19,52 10,44" fill="${a.cloak}" stroke="${a.accent}" stroke-width="1.4"/>
                <polygon points="50,34 41,46 45,52 54,44" fill="${a.cloak}" stroke="${a.accent}" stroke-width="1.4"/>`;
      case "circlet":
        return `<path d="M18 28 C18 15 24 11 32 11 C40 11 46 15 46 28 C42 20 37 18 32 18 C27 18 22 20 18 28 Z" fill="${a.hair}"/>
                <path d="M17 21 Q32 17 47 21" fill="none" stroke="${a.accent}" stroke-width="2.6"/>
                <path d="M17 21 L9 12 L18 16 Z M47 21 L55 12 L46 16 Z" fill="#E6F4F1"/>
                <polygon points="32,14 35,19 32,23 29,19" fill="${a.accent}"/>`;
      default:
        return "";
    }
  }

  function renderAvatarSvg(id) {
    const a = getAvatar(id);
    const gid = `av-bg-${a.id}`;
    const showFace = a.head !== "astronaut" && a.head !== "diver";
    const showEyes = showFace && a.head !== "visor";
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${a.bg[0]}"/>
          <stop offset="100%" stop-color="${a.bg[1]}"/>
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill="url(#${gid})"/>
      <path d="M10 64 C11 47 20 41 32 41 C44 41 53 47 54 64 Z" fill="${a.cloak}"/>
      <path d="M22 44 Q32 51 42 44 L44 50 Q32 57 20 50 Z" fill="${a.scarf}"/>
      ${showFace ? `<rect x="27" y="36" width="10" height="9" rx="4" fill="${a.skin}"/>
      <ellipse cx="32" cy="28" rx="12" ry="13" fill="${a.skin}"/>` : ""}
      ${showEyes ? `<circle cx="27.5" cy="28.5" r="1.7" fill="#1C1917"/>
      <circle cx="36.5" cy="28.5" r="1.7" fill="#1C1917"/>
      <path d="M28.5 34.5 Q32 37 35.5 34.5" fill="none" stroke="#6E4735" stroke-width="1.6" stroke-linecap="round"/>` : ""}
      ${headSvg(a)}
    </svg>`;
  }

  // Pure Canvas 2D circular portrait (safe for Share Poster PNG export with zero CORS/taint)
  function drawAvatarCanvas(ctx, cx, cy, r, id) {
    const a = getAvatar(id);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, a.bg[0]);
    grad.addColorStop(1, a.bg[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const s = r / 32;
    ctx.translate(cx - r, cy - r);
    ctx.scale(s, s);

    // Shoulders
    ctx.fillStyle = a.cloak;
    ctx.beginPath(); ctx.moveTo(10, 64); ctx.bezierCurveTo(11, 47, 20, 41, 32, 41); ctx.bezierCurveTo(44, 41, 53, 47, 54, 64); ctx.closePath(); ctx.fill();
    // Scarf
    ctx.fillStyle = a.scarf;
    ctx.beginPath(); ctx.moveTo(22, 44); ctx.quadraticCurveTo(32, 51, 42, 44); ctx.lineTo(44, 50); ctx.quadraticCurveTo(32, 57, 20, 50); ctx.closePath(); ctx.fill();

    if (a.head === "astronaut") {
      ctx.fillStyle = "#EEF3F8"; ctx.beginPath(); ctx.arc(32, 28, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1E293B"; ctx.strokeStyle = a.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(19, 19, 26, 16, 8); ctx.fill(); ctx.stroke();
    } else if (a.head === "diver") {
      ctx.fillStyle = "#B57E43"; ctx.beginPath(); ctx.arc(32, 28, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1D4E5F"; ctx.strokeStyle = "#E0B06A"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(32, 27, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = a.skin; ctx.beginPath(); ctx.ellipse(32, 28, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
      if (a.head === "visor") {
        ctx.fillStyle = a.accent; ctx.beginPath(); ctx.roundRect(19, 24, 26, 7, 3.5); ctx.fill();
      } else {
        ctx.fillStyle = "#1C1917";
        ctx.beginPath(); ctx.arc(27.5, 28.5, 1.8, 0, Math.PI * 2); ctx.arc(36.5, 28.5, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      // Simple hat/hair silhouette
      ctx.fillStyle = a.head === "kasa" ? "#D8B36A" : a.head === "helm" ? a.accent : a.head === "turban" ? a.accent : a.head === "magehat" ? a.cloak : a.cloak;
      if (a.head === "magehat") {
        ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(32, 4); ctx.lineTo(48, 24); ctx.closePath(); ctx.fill();
      } else if (a.head === "kasa") {
        ctx.beginPath(); ctx.moveTo(6, 25); ctx.quadraticCurveTo(32, 4, 58, 25); ctx.closePath(); ctx.fill();
      } else if (a.head === "hood" || a.head === "furhood" || a.head === "cosmichood" || a.head === "helm") {
        ctx.beginPath(); ctx.arc(32, 25, 15, Math.PI, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = a.hair; ctx.beginPath(); ctx.arc(32, 24, 13, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a.accent; ctx.fillRect(19, 19, 26, 4.5);
      }
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = a.accent; ctx.lineWidth = Math.max(2, r * 0.09); ctx.stroke();
    ctx.restore();
  }

  window.LONGSHOT_AVATARS = { AVATARS, getAvatar, renderAvatarSvg, drawAvatarCanvas };
})();
