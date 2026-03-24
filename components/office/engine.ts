import type { Character } from "./types";
import {
  TILE_SIZE,
  OFFICE_COLS,
  OFFICE_ROWS,
  FLOOR_MAP,
  AGENT_DESKS,
  CharacterState,
  Direction,
} from "./types";
import {
  getSpriteFrame,
  getCharacterImage,
  SPRITE_W,
  SPRITE_H,
} from "./sprites";
import type { AgentId } from "@/lib/agents/types";
import { AGENT_META } from "@/lib/agents/types";

// Animation constants
const WALK_SPEED = 48; // px/sec
const WALK_FRAME_DURATION = 0.15;
const TYPE_FRAME_DURATION = 0.3;
const SITTING_OFFSET = 6;

// Colors
const FLOOR_COLOR = "#2a2a3e";
const FLOOR_COLOR_ALT = "#252538";
const WALL_COLOR = "#1a1a2e";
const DESK_COLOR = "#5a4a3a";
const DESK_TOP_COLOR = "#6b5a48";

// BFS pathfinding
function findPath(
  startCol: number,
  startRow: number,
  endCol: number,
  endRow: number
): Array<{ col: number; row: number }> {
  if (startCol === endCol && startRow === endRow) return [];

  const key = (c: number, r: number) => `${c},${r}`;
  const visited = new Set<string>();
  visited.add(key(startCol, startRow));

  const parent = new Map<string, string>();
  const queue = [{ col: startCol, row: startRow }];

  const dirs = [
    { dc: 0, dr: -1 },
    { dc: 0, dr: 1 },
    { dc: -1, dr: 0 },
    { dc: 1, dr: 0 },
  ];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const ck = key(curr.col, curr.row);

    if (curr.col === endCol && curr.row === endRow) {
      const path: Array<{ col: number; row: number }> = [];
      let k = key(endCol, endRow);
      while (k !== key(startCol, startRow)) {
        const [c, r] = k.split(",").map(Number);
        path.unshift({ col: c, row: r });
        k = parent.get(k)!;
      }
      return path;
    }

    for (const d of dirs) {
      const nc = curr.col + d.dc;
      const nr = curr.row + d.dr;
      const nk = key(nc, nr);
      if (visited.has(nk)) continue;
      if (
        nr < 0 || nr >= OFFICE_ROWS || nc < 0 || nc >= OFFICE_COLS ||
        FLOOR_MAP[nr][nc] === 0
      ) continue;
      visited.add(nk);
      parent.set(nk, ck);
      queue.push({ col: nc, row: nr });
    }
  }
  return [];
}

function tileCenter(col: number, row: number) {
  return {
    x: col * TILE_SIZE + TILE_SIZE / 2,
    y: row * TILE_SIZE + TILE_SIZE / 2,
  };
}

// Create initial characters (all idle in center)
export function createCharacters(): Character[] {
  return AGENT_DESKS.map((desk, i) => {
    const meta = AGENT_META[desk.agentId as AgentId];
    const startCol = Math.floor(OFFICE_COLS / 2);
    const startRow = Math.floor(OFFICE_ROWS / 2);
    const center = tileCenter(startCol, startRow);
    return {
      id: desk.agentId,
      name: meta.name,
      color: meta.color,
      palette: meta.characterIndex,
      state: CharacterState.IDLE,
      dir: Direction.DOWN,
      x: center.x,
      y: center.y,
      tileCol: startCol,
      tileRow: startRow,
      targetCol: desk.seatCol,
      targetRow: desk.seatRow,
      path: [],
      moveProgress: 0,
      frame: 0,
      frameTimer: 0,
      statusMessage: "Waiting...",
    };
  });
}

// Send character to their desk
export function activateCharacter(ch: Character) {
  const desk = AGENT_DESKS.find((d) => d.agentId === ch.id);
  if (!desk) return;

  const path = findPath(ch.tileCol, ch.tileRow, desk.seatCol, desk.seatRow);
  if (path.length > 0) {
    ch.path = path;
    ch.moveProgress = 0;
    ch.state = CharacterState.WALK;
    ch.frame = 0;
    ch.frameTimer = 0;
  } else {
    // Already at desk
    ch.state = CharacterState.TYPE;
    ch.dir = desk.seatDir;
    ch.frame = 0;
  }
}

export function completeCharacter(ch: Character) {
  ch.state = CharacterState.DONE;
  ch.frame = 0;
  ch.frameTimer = 0;
}

// Update character animation
export function updateCharacter(ch: Character, dt: number) {
  ch.frameTimer += dt;

  switch (ch.state) {
    case CharacterState.TYPE: {
      if (ch.frameTimer >= TYPE_FRAME_DURATION) {
        ch.frameTimer -= TYPE_FRAME_DURATION;
        ch.frame = (ch.frame + 1) % 2;
      }
      break;
    }

    case CharacterState.DONE: {
      if (ch.frameTimer >= TYPE_FRAME_DURATION) {
        ch.frameTimer -= TYPE_FRAME_DURATION;
        ch.frame = (ch.frame + 1) % 2;
      }
      break;
    }

    case CharacterState.IDLE: {
      ch.frame = 0;
      break;
    }

    case CharacterState.WALK: {
      if (ch.frameTimer >= WALK_FRAME_DURATION) {
        ch.frameTimer -= WALK_FRAME_DURATION;
        ch.frame = (ch.frame + 1) % 4;
      }

      if (ch.path.length === 0) {
        const center = tileCenter(ch.tileCol, ch.tileRow);
        ch.x = center.x;
        ch.y = center.y;

        const desk = AGENT_DESKS.find((d) => d.agentId === ch.id);
        if (
          desk &&
          ch.tileCol === desk.seatCol &&
          ch.tileRow === desk.seatRow
        ) {
          ch.state = CharacterState.TYPE;
          ch.dir = desk.seatDir;
        } else {
          ch.state = CharacterState.IDLE;
        }
        ch.frame = 0;
        ch.frameTimer = 0;
        break;
      }

      const next = ch.path[0];
      // Direction
      const dc = next.col - ch.tileCol;
      const dr = next.row - ch.tileRow;
      if (dc > 0) ch.dir = Direction.RIGHT;
      else if (dc < 0) ch.dir = Direction.LEFT;
      else if (dr > 0) ch.dir = Direction.DOWN;
      else ch.dir = Direction.UP;

      ch.moveProgress += (WALK_SPEED / TILE_SIZE) * dt;

      const from = tileCenter(ch.tileCol, ch.tileRow);
      const to = tileCenter(next.col, next.row);
      const t = Math.min(ch.moveProgress, 1);
      ch.x = from.x + (to.x - from.x) * t;
      ch.y = from.y + (to.y - from.y) * t;

      if (ch.moveProgress >= 1) {
        ch.tileCol = next.col;
        ch.tileRow = next.row;
        ch.x = to.x;
        ch.y = to.y;
        ch.path.shift();
        ch.moveProgress = 0;
      }
      break;
    }
  }
}

// Render the entire office
export function renderOffice(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  characters: Character[],
  zoom: number
) {
  const s = TILE_SIZE * zoom;
  const mapW = OFFICE_COLS * s;
  const mapH = OFFICE_ROWS * s;
  const offsetX = Math.floor((canvasW - mapW) / 2);
  const offsetY = Math.floor((canvasH - mapH) / 2);

  // Clear
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = "#0a0a14";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Draw floor tiles
  for (let r = 0; r < OFFICE_ROWS; r++) {
    for (let c = 0; c < OFFICE_COLS; c++) {
      const tile = FLOOR_MAP[r][c];
      if (tile === 0) {
        ctx.fillStyle = WALL_COLOR;
      } else {
        ctx.fillStyle = (r + c) % 2 === 0 ? FLOOR_COLOR : FLOOR_COLOR_ALT;
      }
      ctx.fillRect(offsetX + c * s, offsetY + r * s, s, s);
    }
  }

  // Draw desks
  for (const desk of AGENT_DESKS) {
    const dx = offsetX + desk.col * s;
    const dy = offsetY + desk.row * s;
    // Desk body (2 tiles wide, 1 tile tall)
    ctx.fillStyle = DESK_COLOR;
    ctx.fillRect(dx - s * 0.25, dy, s * 1.5, s);
    // Desk top surface
    ctx.fillStyle = DESK_TOP_COLOR;
    ctx.fillRect(dx - s * 0.25, dy, s * 1.5, s * 0.2);
    // Monitor (small rectangle on desk)
    ctx.fillStyle = "#333355";
    ctx.fillRect(dx + s * 0.15, dy + s * 0.05, s * 0.7, s * 0.5);
    ctx.fillStyle = "#4466aa";
    ctx.fillRect(dx + s * 0.2, dy + s * 0.1, s * 0.6, s * 0.35);
  }

  // Collect all drawables for z-sorting
  type Drawable = { zY: number; draw: () => void };
  const drawables: Drawable[] = [];

  // Characters
  for (const ch of characters) {
    const img = getCharacterImage(ch.palette);
    if (!img) continue;

    const sittingOffset =
      ch.state === CharacterState.TYPE ? SITTING_OFFSET : 0;
    const { frame: sf, flip } = getSpriteFrame(ch.state, ch.dir, ch.frame);

    const drawX = Math.round(offsetX + ch.x * zoom - (SPRITE_W * zoom) / 2);
    const drawY = Math.round(
      offsetY + (ch.y + sittingOffset) * zoom - SPRITE_H * zoom
    );
    const charZY = ch.y + TILE_SIZE / 2;

    const capturedImg = img;
    const capturedSf = sf;
    const capturedFlip = flip;

    drawables.push({
      zY: charZY,
      draw: () => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (capturedFlip) {
          ctx.translate(drawX + SPRITE_W * zoom, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(
            capturedImg,
            capturedSf.sx,
            capturedSf.sy,
            capturedSf.sw,
            capturedSf.sh,
            0,
            0,
            SPRITE_W * zoom,
            SPRITE_H * zoom
          );
        } else {
          ctx.drawImage(
            capturedImg,
            capturedSf.sx,
            capturedSf.sy,
            capturedSf.sw,
            capturedSf.sh,
            drawX,
            drawY,
            SPRITE_W * zoom,
            SPRITE_H * zoom
          );
        }
        ctx.restore();
      },
    });
  }

  // Sort by zY and draw
  drawables.sort((a, b) => a.zY - b.zY);
  for (const d of drawables) {
    d.draw();
  }

  // Draw labels and speech bubbles (on top of everything)
  ctx.textAlign = "center";
  for (const ch of characters) {
    const screenX = offsetX + ch.x * zoom;
    const sittingOffset =
      ch.state === CharacterState.TYPE ? SITTING_OFFSET : 0;
    const screenY = offsetY + (ch.y + sittingOffset) * zoom - SPRITE_H * zoom;

    // Name label
    const fontSize = Math.max(8, Math.round(zoom * 3));
    ctx.font = `${fontSize}px "PixelSans", monospace`;
    ctx.fillStyle = ch.color;
    ctx.fillText(ch.name, screenX, screenY - fontSize * 0.5);

    // Status bubble
    if (ch.statusMessage && ch.state !== CharacterState.IDLE) {
      const bubbleY = screenY - fontSize * 1.8;
      const bubbleFontSize = Math.max(6, Math.round(zoom * 2.2));
      ctx.font = `${bubbleFontSize}px "PixelSans", monospace`;

      // Bubble background
      const textWidth = ctx.measureText(ch.statusMessage).width;
      const padding = zoom * 2;
      ctx.fillStyle = "rgba(30, 30, 46, 0.9)";
      ctx.fillRect(
        screenX - textWidth / 2 - padding,
        bubbleY - bubbleFontSize * 0.8,
        textWidth + padding * 2,
        bubbleFontSize * 1.4
      );
      ctx.strokeStyle = ch.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        screenX - textWidth / 2 - padding,
        bubbleY - bubbleFontSize * 0.8,
        textWidth + padding * 2,
        bubbleFontSize * 1.4
      );

      // Status text
      ctx.fillStyle = "#e0e0e8";
      ctx.fillText(ch.statusMessage, screenX, bubbleY);
    }

    // Done checkmark
    if (ch.state === CharacterState.DONE) {
      const checkSize = Math.max(8, zoom * 4);
      ctx.fillStyle = "#4ADE80";
      ctx.font = `${checkSize}px "PixelSans", monospace`;
      ctx.fillText("\u2713", screenX, screenY - fontSize * 2.5);
    }
  }
}
