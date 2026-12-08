// In-page helper (injected with page.evaluate): put the session on any level with a scripted
// board, like scenes.js does, so the trailer can show reactions at every altitude.
export const STAGE = async ({ level = 1, board = [], piece = null, next = null, meter = 0, keepStart = false, drained = 0 }) => {
  const core = await import('./src/core.js');
  const session = await import('./src/session.js');
  const s = window.mb.sess;
  s.store.set('mb_seen', Array.from({ length: 100 }, (_, i) => i + 1));
  session.start(s, level);
  const g = s.game;
  if (!keepStart) g.grid = core.emptyGrid();
  for (const b of board) core.placeBlock(g, b);
  if (piece) {
    const mats = piece.mats.length === 1 ? Array(4).fill(piece.mats[0]) : piece.mats;
    g.piece = { m: mats[0], mats, cells: core.SHAPES[piece.shape ?? 1].map(([a, b]) => [a, b]), x: piece.x ?? 4, y: (piece.y ?? 0) * core.S };
  }
  if (next) {
    const mats = next.length === 1 ? Array(4).fill(next[0]) : next;
    g.next = { m: mats[0], shape: core.SHAPES[1], mats };
    g.queue = [];
  }
  g.meter = meter;
  g.drained = drained;
  if (drained === 'near') g.drained = g.cfg.goal.pieces * core.PIECE - 40;
  return { level, goal: g.cfg.goal, left: g.left };
};
