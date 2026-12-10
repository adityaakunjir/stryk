/**
 * Draws a player's STRYK card into a shareable 1080x1350 PNG (Instagram
 * portrait) entirely on the phone. No server work, no extra API calls.
 * Mirrors the layout of components/player-card-art.tsx.
 */

import { cardNameSize } from "@/lib/card-name";

type Stat = { label: string; value: number };

export type CardImageInput = {
  name: string;
  username?: string;
  rating: number;
  position: string;
  playStyle: string;
  avatar?: string;
  stats: Stat[];
};

const W = 1080;
const H = 1350;
const CARD_W = 760;
const CARD_H = Math.round((CARD_W * 1878) / 1417);
const CARD_X = (W - CARD_W) / 2;
const CARD_Y = 150;

function loadImage(src: string, crossOrigin = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Couldn't load ${src}`));
    img.src = src;
  });
}

function fontFamily(variable: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
    || getComputedStyle(document.body).getPropertyValue(variable).trim();
  return value ? `${value}, ${fallback}` : fallback;
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${px}px`;
}

/** Draws the avatar clipped to the card shape and faded out under the face, like the live card. */
async function drawAvatar(ctx: CanvasRenderingContext2D, src: string, mask: HTMLImageElement) {
  let img: HTMLImageElement;
  try {
    img = await loadImage(src, true);
  } catch {
    return;
  }
  const layer = document.createElement("canvas");
  layer.width = CARD_W;
  layer.height = CARD_H;
  const l = layer.getContext("2d");
  if (!l) return;

  // object-cover, object-top into the top 66% of the card.
  const boxH = CARD_H * 0.66;
  const scale = Math.max(CARD_W / img.width, boxH / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  l.drawImage(img, (CARD_W - dw) / 2, 0, dw, dh);

  l.globalCompositeOperation = "destination-in";
  l.drawImage(mask, 0, 0, CARD_W, CARD_H);
  const fade = l.createLinearGradient(0, 0, 0, CARD_H);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(0.5, "rgba(0,0,0,1)");
  fade.addColorStop(0.66, "rgba(0,0,0,0)");
  l.fillStyle = fade;
  l.fillRect(0, 0, CARD_W, CARD_H);

  try {
    // A cross-origin avatar without CORS headers taints the canvas; skip it rather than fail the share.
    l.getImageData(0, 0, 1, 1);
  } catch {
    return;
  }
  ctx.drawImage(layer, CARD_X, CARD_Y + 1);
}

export async function renderCardImage(input: CardImageInput): Promise<Blob> {
  const display = fontFamily("--stryk-font-bebas", "Impact, sans-serif");
  const sans = fontFamily("--stryk-font-inter", "system-ui, sans-serif");
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([document.fonts.load(`80px ${display}`), document.fonts.load(`600 40px ${sans}`)]).catch(() => undefined);
  }

  const [base, frame, wordmark] = await Promise.all([
    loadImage("/player_card.mobile.webp"),
    loadImage("/player_card_frame.webp"),
    loadImage("/stryk-wordmark.webp").catch(() => null),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas isn't available");

  // Background: ground with a soft gold glow behind the card.
  ctx.fillStyle = "#0B0B0A";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, CARD_Y + CARD_H * 0.45, 40, W / 2, CARD_Y + CARD_H * 0.45, 640);
  glow.addColorStop(0, "rgba(201,164,92,0.28)");
  glow.addColorStop(1, "rgba(201,164,92,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  if (wordmark) {
    const h = 30;
    const w = (wordmark.width / wordmark.height) * h;
    ctx.drawImage(wordmark, (W - w) / 2, 66, w, h);
  }

  ctx.drawImage(base, CARD_X, CARD_Y, CARD_W, CARD_H);
  if (input.avatar) await drawAvatar(ctx, input.avatar, base);
  ctx.drawImage(frame, CARD_X, CARD_Y + 1, CARD_W, CARD_H);

  const cq = CARD_W / 100;
  const shadow = () => {
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4 * (CARD_W / 280);
    ctx.shadowOffsetY = 2 * (CARD_W / 280);
  };
  const noShadow = () => {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };

  // Rating and position, stacked and centred on each other.
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  setSpacing(ctx, 0);
  ctx.font = `700 ${17 * cq}px ${display}`;
  const ratingText = String(input.rating);
  const ratingW = ctx.measureText(ratingText).width;
  ctx.font = `600 ${7 * cq}px ${display}`;
  setSpacing(ctx, 0.7 * cq);
  const posW = ctx.measureText(input.position).width;
  const colW = Math.max(ratingW, posW);
  const colX = CARD_X + 13 * cq;
  const colY = CARD_Y + CARD_H * 0.15;
  shadow();
  setSpacing(ctx, 0);
  ctx.font = `700 ${17 * cq}px ${display}`;
  ctx.fillStyle = "#F4E3B5";
  ctx.fillText(ratingText, colX + (colW - ratingW) / 2, colY);
  ctx.font = `600 ${7 * cq}px ${display}`;
  setSpacing(ctx, 0.7 * cq);
  ctx.fillStyle = "#D8C18E";
  ctx.fillText(input.position, colX + (colW - posW) / 2, colY + 17 * cq * 0.85 + 0.5 * cq);
  noShadow();

  // Name plate.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const nameSize = cardNameSize(input.name) * cq;
  ctx.font = `700 ${nameSize}px ${display}`;
  setSpacing(ctx, nameSize * 0.1);
  ctx.fillStyle = "#2A1B0A";
  const fullName = input.name.trim().toUpperCase();
  const maxNameW = CARD_W * 0.6;
  let name = fullName;
  if (ctx.measureText(name).width > maxNameW) {
    while (name.length > 1 && ctx.measureText(`${name}…`).width > maxNameW) name = name.slice(0, -1);
    name = `${name.trimEnd()}…`;
  }
  ctx.fillText(name, W / 2, CARD_Y + CARD_H * 0.617);

  // Play style.
  ctx.textBaseline = "top";
  ctx.font = `700 ${4 * cq}px ${display}`;
  setSpacing(ctx, 0.8 * cq);
  ctx.fillStyle = "#C89B3C";
  ctx.fillText(input.playStyle.toUpperCase(), W / 2, CARD_Y + CARD_H * 0.658);

  // Stat grid: two rows of three.
  const rows = [["PAC", "SHO", "PAS"], ["DRI", "DEF", "PHY"]];
  const value = (label: string) => input.stats.find((s) => s.label === label)?.value ?? 50;
  const innerX = CARD_X + 12 * cq + cq;
  const innerW = CARD_W * 0.76 - 2 * cq;
  const cellW = innerW * 0.32;
  const gap = (innerW - cellW * 3) / 2;
  rows.forEach((row, r) => {
    const y = CARD_Y + CARD_H * 0.75 + r * (7 * cq + 2 * cq);
    row.forEach((label, c) => {
      const cx = innerX + c * (cellW + gap) + cellW / 2;
      ctx.textBaseline = "alphabetic";
      setSpacing(ctx, 0);
      ctx.font = `700 ${7 * cq}px ${display}`;
      const v = String(value(label));
      const vW = ctx.measureText(v).width;
      ctx.font = `400 ${4.4 * cq}px ${display}`;
      const lW = ctx.measureText(label).width;
      const total = vW + 1.2 * cq + lW;
      const startX = cx - total / 2;
      const baseline = y + 7 * cq * 0.85;
      ctx.textAlign = "left";
      ctx.font = `700 ${7 * cq}px ${display}`;
      ctx.fillStyle = "#E8D196";
      ctx.fillText(v, startX, baseline);
      ctx.font = `400 ${4.4 * cq}px ${display}`;
      ctx.fillStyle = "rgba(232,209,150,0.8)";
      ctx.fillText(label, startX + vW + 1.2 * cq, baseline);
    });
  });

  // Footer: handle and where to get a card.
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  setSpacing(ctx, 0);
  const footY = CARD_Y + CARD_H + 78;
  if (input.username) {
    ctx.font = `600 40px ${sans}`;
    ctx.fillStyle = "#F5F3EE";
    ctx.fillText(`@${input.username}`, W / 2, footY);
  }
  ctx.font = `400 28px ${sans}`;
  ctx.fillStyle = "rgba(245,243,238,0.54)";
  ctx.fillText("Make your card at stryk.games", W / 2, footY + (input.username ? 50 : 0));

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the image"))), "image/png"),
  );
}

/** Opens the phone's share sheet with the card image, or downloads it where sharing files isn't supported. */
export async function shareCardImage(input: CardImageInput): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderCardImage(input);
  const fileName = `stryk-${(input.username || "card").replace(/[^a-z0-9_-]/gi, "")}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "My STRYK card", text: "My STRYK card. Make yours at stryk.games" });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      throw e;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
