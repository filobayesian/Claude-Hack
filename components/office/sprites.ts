// Sprite sheet layout per character (from pixel-agents):
// Each character PNG is 112x96 pixels
// 7 columns (16px each): walk1, walk2, walk3, type1, type2, read1, read2 (we'll alias walk4 = walk2 for 4-frame cycle)
// 3 rows (32px each): down, up, right (left = right flipped)
// Character sprite is 16px wide x 24px tall, bottom-aligned in the 32px row (8px padding top)

const SPRITE_W = 16;
const SPRITE_H = 32; // full row height
const CHAR_H = 24;   // actual character height (bottom-aligned)
const FRAME_COLS = 7;
const DIR_ROWS = 3; // down, up, right

export interface SpriteFrame {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

// Frame indices in the sprite sheet
const WALK_FRAMES = [0, 1, 2, 1]; // 4-frame walk cycle using 3 unique frames
const TYPE_FRAMES = [3, 4]; // type1, type2
const READ_FRAMES = [5, 6]; // read1, read2

// Direction row mapping
const DIR_ROW = {
  0: 0, // DOWN
  1: 1, // UP
  2: 2, // RIGHT
  3: 2, // LEFT (flipped RIGHT)
} as const;

export function getSpriteFrame(
  state: string,
  direction: number,
  frame: number
): { frame: SpriteFrame; flip: boolean } {
  const dirRow = DIR_ROW[direction as keyof typeof DIR_ROW] ?? 0;
  const flip = direction === 3; // LEFT = flipped RIGHT

  let col: number;
  switch (state) {
    case "type":
      col = TYPE_FRAMES[frame % 2];
      break;
    case "done":
      col = READ_FRAMES[frame % 2];
      break;
    case "walk":
      col = WALK_FRAMES[frame % 4];
      break;
    case "idle":
    default:
      col = 1; // standing pose (walk frame 2)
      break;
  }

  return {
    frame: {
      sx: col * SPRITE_W,
      sy: dirRow * SPRITE_H,
      sw: SPRITE_W,
      sh: SPRITE_H,
    },
    flip,
  };
}

// Preload all character images
const characterImages: Map<number, HTMLImageElement> = new Map();

export function loadCharacterSprite(palette: number): Promise<HTMLImageElement> {
  const existing = characterImages.get(palette);
  if (existing && existing.complete) return Promise.resolve(existing);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      characterImages.set(palette, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = `/assets/characters/char_${palette}.png`;
  });
}

export function getCharacterImage(palette: number): HTMLImageElement | null {
  const img = characterImages.get(palette);
  return img && img.complete ? img : null;
}

export { SPRITE_W, SPRITE_H, CHAR_H };
