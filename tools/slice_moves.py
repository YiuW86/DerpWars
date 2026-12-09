#!/usr/bin/env python3
"""Cut the MOVES and FX sprite sheets (assets/src/<id>_moves.webp, <id>_fx.webp) into atlases for the game.

Writes assets/sprites/<id>_moves.png, assets/sprites/<id>_fx.png and assets/sprites/moves.js
(window.MOVES_META). Run from the repository root:  python3 tools/slice_moves.py
Needs Pillow and numpy (and scipy for the flood fill).

Sheets: 4 rows x 6 square cells with a label column on the left, pure black background,
the character facing RIGHT (the original sheets face left).
Frame = [x, y, w, h, anchorX, anchorY] like sprites.js: the anchor is the cell's centre on the ground line
(for FX: the cell centre, plus anchorBottomY = the row's common bottom line, for effects that sit on the floor).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARS = ['chicken', 'panda', 'fox', 'hamster', 'raccoon', 'frog', 'cat']
INSET = 5      # pixels skipped inside each grid line
EDGE_FADE = 14 # effects that touch a cell border fade out over this many pixels


def detect_grid(a):
    """Grid lines: long runs of dark grey pixels (the same test as tools/slicer.html)."""
    mx, mn = a.max(2).astype(int), a.min(2).astype(int)
    line = (mx >= 28) & (mx <= 120) & (mx - mn < 22)
    def clusters(counts, length):
        on = counts > length * 0.5
        out, start = [], None
        for i, v in enumerate(list(on) + [False]):
            if v and start is None: start = i
            if not v and start is not None: out.append((start + i - 1) // 2); start = None
        res = []
        for v in out:
            if not res or v - res[-1] >= 20: res.append(v)
        return res
    return clusters(line.sum(0), a.shape[0]), clusters(line.sum(1), a.shape[1])


def key_cell(rgb, fx=False):
    """RGBA with the black background (connected to the cell border) made transparent and soft edges."""
    h, w, _ = rgb.shape
    bg = rgb.max(2) <= 26
    lab, _ = ndimage.label(bg)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    seen = np.isin(lab, list(border))
    if fx: seen = bg  # effects: black inside rings/holes is background too
    alpha = np.where(seen, 0, 255).astype(np.float32)
    # Pixels next to the background fade with their brightness (anti-aliased edge).
    near = ndimage.binary_dilation(seen) & ~seen
    v = rgb.max(2).astype(np.float32)
    alpha[near] = np.clip((v[near] - 10) * 4, 0, 255)
    # Fade anything that reaches the cell border (flames, smoke cut off by the grid).
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(np.float32)
    alpha *= np.clip(d / EDGE_FADE, 0, 1)
    return np.dstack([rgb, alpha.astype(np.uint8)])


def bbox(rgba):
    ys, xs = np.nonzero(rgba[:, :, 3] > 40)
    if not len(xs): return None
    return xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1


def slice_sheet(path, fx=False):
    a = np.array(Image.open(path).convert('RGB'))
    cols, rows = detect_grid(a)
    cols, rows = cols[-7:], rows[-5:]
    if len(cols) != 7 or len(rows) != 5:
        raise SystemExit(f'{path}: grid not found cols={cols} rows={rows}')
    cells = []
    for r in range(4):
        for c in range(6):
            x0, x1, y0, y1 = cols[c] + INSET, cols[c + 1] - INSET, rows[r] + INSET, rows[r + 1] - INSET
            cell = key_cell(a[y0:y1, x0:x1], fx)
            cells.append((cell, bbox(cell), x1 - x0, y1 - y0))
    return cells


def pack(cells, out_png):
    slot_w = max(b[2] for _, b, _, _ in cells if b) + 2
    slot_h = max(b[3] for _, b, _, _ in cells if b) + 2
    atlas = Image.new('RGBA', (slot_w * 6, slot_h * 4))
    places = []
    for i, (cell, b, _, _) in enumerate(cells):
        sx, sy = (i % 6) * slot_w + 1, (i // 6) * slot_h + 1
        places.append((sx, sy))
        if b:
            x, y, w, h = b
            atlas.paste(Image.fromarray(cell[y:y + h, x:x + w]), (sx, sy))
    atlas.save(out_png, optimize=True)
    return places


def main():
    meta = {'chars': {}, 'fx': {}}
    for n in CHARS:
        mp, fp = f'{ROOT}/assets/src/{n}_moves.webp', f'{ROOT}/assets/src/{n}_fx.webp'
        if not (os.path.exists(mp) and os.path.exists(fp)):
            print(f'{n}: no moves/fx sheets yet, skipped'); continue
        # Moves: ground = median gap under the feet of the ready poses (first column), body height = their median height.
        cells = slice_sheet(mp)
        ready = [cells[r * 6] for r in range(4) if cells[r * 6][1]]
        ground = int(np.median([ch - (b[1] + b[3]) for _, b, _, ch in ready]))
        body_h = int(np.median([b[3] for _, b, _, _ in ready[:3]]))
        places = pack(cells, f'{ROOT}/assets/sprites/{n}_moves.png')
        frames = []
        for (cell, b, cw, ch), (sx, sy) in zip(cells, places):
            frames.append(None if not b else [sx, sy, b[2], b[3], round(cw / 2 - b[0]), round(ch - ground - b[1])])
        meta['chars'][n] = {'frames': frames, 'bodyH': body_h}
        # FX: centre anchor, plus a per-row bottom line for effects that sit on the floor.
        cells = slice_sheet(fp, True)
        places = pack(cells, f'{ROOT}/assets/sprites/{n}_fx.png')
        frames = []
        for r in range(4):
            row = cells[r * 6:(r + 1) * 6]
            gap = int(np.median([ch - (b[1] + b[3]) for _, b, _, ch in row if b]))
            for (cell, b, cw, ch), (sx, sy) in zip(row, places[r * 6:(r + 1) * 6]):
                frames.append(None if not b else [sx, sy, b[2], b[3], round(cw / 2 - b[0]), round(ch / 2 - b[1]), round(ch - gap - b[1])])
        meta['fx'][n] = {'frames': frames}
        print(f'{n}: ground {ground}px, body {body_h}px')
    with open(f'{ROOT}/assets/sprites/moves.js', 'w') as f:
        f.write('// Generated by tools/slice_moves.py. Frame = [x, y, w, h, anchorX, anchorY(, anchorBottomY for FX)]. Sheets face RIGHT.\n')
        f.write('window.MOVES_META = ' + json.dumps(meta, separators=(',', ':'), default=int) + ';\n')


if __name__ == '__main__':
    main()
