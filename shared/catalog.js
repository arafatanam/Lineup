// Shared by the frontend (cards, barber card) and the API (prompts, validation).
// 12 cuts so every grid layout (2, 3, 4 or 6 columns) fills complete rows.

export const CUTS = [
  {
    id: 'mid-skin-fade',
    name: 'Mid Skin Fade',
    group: 'Short',
    prompt:
      'a mid skin fade: sides and back faded from bare skin at the temple line up to about 1 inch, top left 2 to 3 inches with natural texture pushed slightly forward, crisp lined-up hairline',
    spec: {
      sides: 'Skin fade starting at the temple line, blended #0 to #3',
      top: '2 to 3 in, scissor cut, point-cut for texture',
      back: 'Faded to skin, rounded neckline',
      finish: 'Matte paste, pushed forward',
    },
    ask: 'Mid skin fade, #0 to #3, scissor top, line up the edges',
  },
  {
    id: 'low-taper',
    name: 'Low Taper',
    group: 'Short',
    prompt:
      'a low taper fade: hair tapered short only around the ears and neckline, sides kept fuller, top 3 to 4 inches styled with natural movement swept to one side',
    spec: {
      sides: 'Low taper around ears only, #2 blended into #4',
      top: '3 to 4 in, layered for movement',
      back: 'Tapered neckline, natural finish',
      finish: 'Light cream, swept to the side',
    },
    ask: 'Low taper fade, keep the sides full, 3 to 4 in on top',
  },
  {
    id: 'buzz-cut',
    name: 'Buzz Cut',
    group: 'Short',
    prompt:
      'a clean even buzz cut about a quarter inch long all over, with a sharp lined-up hairline and a tidy neckline',
    spec: {
      sides: '#2 guard all over',
      top: '#2 guard, same length as sides',
      back: 'Squared neckline, cleaned up',
      finish: 'No product needed',
    },
    ask: '#2 all over, line up the front and neckline',
  },
  {
    id: 'textured-crop',
    name: 'Textured Crop',
    group: 'Short',
    prompt:
      'a textured French crop: high fade on the sides, about 2 inches of choppy textured hair on top brushed forward into a short blunt fringe',
    spec: {
      sides: 'High fade, #1 blended into #3',
      top: '2 in, heavily texturized, choppy',
      back: 'High fade, blended',
      finish: 'Sea salt spray or matte clay, forward',
    },
    ask: 'Textured French crop, high fade #1, short blunt fringe',
  },
  {
    id: 'pompadour',
    name: 'Modern Pompadour',
    group: 'Medium',
    prompt:
      'a modern pompadour: short tapered sides, 4 to 5 inches on top swept up and back with strong volume at the front',
    spec: {
      sides: 'Tapered, #2 to #3, no skin',
      top: '4 to 5 in, longest at the front',
      back: 'Tapered, natural neckline',
      finish: 'Blow-dry up and back, pomade',
    },
    ask: 'Pompadour, tapered #2 sides, keep 4 to 5 in up front',
  },
  {
    id: 'curtains',
    name: 'Curtains',
    group: 'Medium',
    prompt:
      'a middle-part curtain haircut: medium length hair about 5 inches on top parted in the center, falling on both sides of the forehead, sides scissor cut over the ears',
    spec: {
      sides: 'Scissor cut, covering the top of the ears',
      top: '5 in, center part, curtain fringe',
      back: 'Scissor cut, soft neckline',
      finish: 'Light cream, air-dried part',
    },
    ask: 'Curtain cut, center part, scissor-only, fringe at brow level',
  },
  {
    id: 'wolf-cut',
    name: 'Wolf Cut',
    group: 'Medium',
    prompt:
      'a wolf cut: shaggy choppy layers with lots of volume at the crown, wispy face-framing fringe and longer tapered layers at the back reaching the neck',
    spec: {
      sides: 'Choppy layers over the ears',
      top: 'Short crown layers for volume',
      back: 'Longer, tapered to the neck',
      finish: 'Texturizing spray, scrunch',
    },
    ask: 'Wolf cut, short crown layers, wispy fringe, length at the back',
  },
  {
    id: 'modern-mullet',
    name: 'Burst Fade Mullet',
    group: 'Medium',
    prompt:
      'a modern mullet with a burst fade curving around the ear, textured short top and noticeably longer hair at the back of the neck',
    spec: {
      sides: 'Burst fade around the ear, #0 to #2',
      top: '2 to 3 in, textured',
      back: 'Kept long, 3 to 4 in past the fade',
      finish: 'Matte clay, messy texture',
    },
    ask: 'Burst fade mullet, keep length at the back, textured top',
  },
  {
    id: 'curly-taper',
    name: 'Curly Top Taper',
    group: 'Textured',
    prompt:
      'a curly top taper: defined natural curls on top about 3 inches tall, sides and back tapered short and clean, sharp lined-up edges',
    spec: {
      sides: 'Taper, #1 blended into #3',
      top: '3 in curls, shaped with scissors, not thinned',
      back: 'Tapered, clean neckline',
      finish: 'Curl cream, define and leave',
    },
    ask: 'Taper #1 to #3, keep 3 in of curl on top, shape it round',
  },
  {
    id: 'blunt-bob',
    name: 'Blunt Bob',
    group: 'Long',
    prompt:
      'a sleek chin-length blunt bob with a sharp straight hemline and no layers, hair tucked naturally behind one ear',
    spec: {
      sides: 'One length, chin level',
      top: 'No layers, side or center part',
      back: 'Blunt hemline, slightly stacked',
      finish: 'Smooth blow-dry, shine spray',
    },
    ask: 'Blunt bob at the chin, one length, no layers',
  },
  {
    id: 'pixie',
    name: 'Textured Pixie',
    group: 'Short',
    prompt:
      'a textured pixie cut: very short tapered sides and back, slightly longer piecey layers on top with a soft side-swept fringe',
    spec: {
      sides: 'Short, tapered close above the ears',
      top: '2 in, piecey layers',
      back: 'Tapered nape',
      finish: 'Wax for separation, side-swept',
    },
    ask: 'Textured pixie, short tapered sides, side-swept fringe',
  },
  {
    id: 'long-layers',
    name: 'Long Layers',
    group: 'Long',
    prompt:
      'long hair past the shoulders with soft face-framing layers starting at the cheekbones and light curtain bangs, natural movement and volume',
    spec: {
      sides: 'Face-framing layers from the cheekbones',
      top: 'Curtain bangs, parted center',
      back: 'Long, layered for movement',
      finish: 'Round-brush blow-out',
    },
    ask: 'Long layers, face-framing from the cheekbones, curtain bangs',
  },
];

export const COLORS = [
  { id: 'natural', name: 'Keep my color', swatch: 'linear-gradient(135deg,#3b2a20,#7a5a44)', prompt: "keep the person's current natural hair color exactly as it is" },
  { id: 'jet-black', name: 'Jet Black', swatch: '#0b0b0d', prompt: 'deep glossy jet black' },
  { id: 'ash-blonde', name: 'Ash Blonde', swatch: '#c9bfa6', prompt: 'cool ash blonde with natural darker roots' },
  { id: 'copper', name: 'Copper', swatch: '#b5541f', prompt: 'rich copper red' },
  { id: 'caramel-balayage', name: 'Caramel Balayage', swatch: 'linear-gradient(135deg,#3a2619,#c48a4e)', prompt: 'brunette base with soft hand-painted caramel balayage toward the ends' },
  { id: 'platinum', name: 'Platinum', swatch: '#e9e6df', prompt: 'icy platinum blonde' },
];

export const FACE_SHAPES = ['oval', 'round', 'square', 'heart', 'oblong', 'diamond'];
export const HAIR_TEXTURES = ['straight', 'wavy', 'curly', 'coily'];

export const findCut = (id) => CUTS.find((c) => c.id === id) || null;
export const findColor = (id) => COLORS.find((c) => c.id === id) || null;
