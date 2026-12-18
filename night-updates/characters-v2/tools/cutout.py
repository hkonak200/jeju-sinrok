#!/usr/bin/env python3
"""Hanji paper background -> clean RGBA PNG (defringed).
Usage: python3 cutout.py in.png out.png [--debug]
v6: adaptive paper threshold (measured on border ring) -> barrier flood fill from border ->
    enclosed regions: pristine paper hole (transparent) vs pale fabric (solid) ->
    soft rim alpha -> colour decontamination.
"""
import sys, numpy as np, cv2
from PIL import Image

def paper_metrics(sm, bg):
    ssum = sm.sum(axis=2) + 1e-3
    s0 = float(bg.sum())
    du0 = (bg[0] - bg[1]) / s0 * 1000.0
    dv0 = (bg[1] - bg[2]) / s0 * 1000.0
    du = (sm[...,0] - sm[...,1]) / ssum * 1000.0 - du0
    dv = (sm[...,1] - sm[...,2]) / ssum * 1000.0 - dv0
    return du, dv

def cutout(path, out, debug=False, punch_holes=True, protect=None, close_k=13):
    img = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    h, w, _ = img.shape
    ring = np.concatenate([img[:10].reshape(-1,3), img[-10:].reshape(-1,3), img[:, :10].reshape(-1,3), img[:, -10:].reshape(-1,3)])
    bg = np.median(ring, axis=0)

    sm = cv2.GaussianBlur(img, (0, 0), 2.0)
    dmax_s = np.abs(sm - bg).max(axis=2)
    k_s = (sm / np.maximum(bg, 1)).mean(axis=2)
    du, dv = paper_metrics(sm, bg)
    # warm paper mottling lies along (du>0, dv>0); pigment moves off that line
    e = np.maximum.reduce([du - dv - 2.0, -dv - 2.5, -du - 2.5, dv - du - 5.0, np.zeros_like(du)])

    ring_d = np.concatenate([dmax_s[:20].ravel(), dmax_s[-20:].ravel(), dmax_s[:, :20].ravel(), dmax_s[:, -20:].ravel()])
    p995 = float(np.percentile(ring_d, 99.5)); p95 = float(np.percentile(ring_d, 95))
    T_FREE = float(np.clip(p995 + 8.0, 12.0, 30.0))
    T_HOLE = float(np.clip(p995 * 0.9 + 2.0, 5.0, 28.0))

    # 1) paper zone flood fill from border.
    #    Soft ground shadow / ink wash on paper (same warm hue, only darker) joins the
    #    border-connected paper zone so it does not stay as a beige sticker.
    shadow_like = (e < 5.0) & (du > 0.0) & (dv > 0.0) & (k_s > 0.70) & (k_s < 0.965) & (dmax_s < 75.0) & (sm.mean(axis=2) > 110)
    allow = ((dmax_s < T_FREE) | shadow_like).astype(np.uint8)
    barrier = (1 - allow).astype(np.uint8)
    barrier_d = cv2.dilate(barrier, np.ones((3,3), np.uint8), iterations=1)
    free = (barrier_d == 0).astype(np.uint8)
    n, labels = cv2.connectedComponents(free, connectivity=4)
    border_labels = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:,0], labels[:,-1]])).tolist())
    border_labels.discard(0)
    outer = np.isin(labels, list(border_labels))

    # 2) enclosed free regions -> paper hole or (pale) fabric
    clean_paper = p995 < 12.0
    hole = np.zeros((h, w), bool)
    for i in range(1, n):
        if i in border_labels: continue
        m = labels == i
        if int(m.sum()) < 16: continue
        med_d = float(np.median(dmax_s[m])); med_e = float(np.median(e[m])); med_k = float(np.median(k_s[m]))
        if clean_paper:
            ok = (med_d < 2.8) and (med_e < 1.2) and (abs(med_k - 1.0) < 0.015)
        else:
            ok = (med_d < T_HOLE) and (med_e < 1.5) and (0.90 < med_k < 1.01)
        if ok and punch_holes: hole |= m
    bgzone = outer | hole
    fg = (~bgzone).astype(np.uint8)

    # 2a) seal thin paint leaks: close the silhouette, then test every newly enclosed
    #     transparent pocket - pristine paper stays clear, pale fabric / skin is filled solid.
    kcl = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close_k, close_k))
    closed = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, kcl)
    pocket = (closed > 0) & (fg == 0)
    npk, plab, pstats, _ = cv2.connectedComponentsWithStats(pocket.astype(np.uint8), connectivity=4)
    filled = 0
    for i in range(1, npk):
        m = plab == i
        if int(m.sum()) < 8: continue
        med_d = float(np.median(dmax_s[m])); med_e = float(np.median(e[m])); med_k = float(np.median(k_s[m]))
        if clean_paper:
            is_paper = (med_d < 2.8) and (med_e < 1.2) and (abs(med_k - 1.0) < 0.015)
        else:
            is_paper = (med_d < T_HOLE) and (med_e < 1.5) and (0.90 < med_k < 1.01)
        if not is_paper:
            fg[m] = 1; filled += int(m.sum())
    bgzone = fg == 0


    # 3) drop tiny paper specks
    n2, lab2, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    keep = np.zeros(n2, bool)
    for i in range(1, n2):
        if stats[i, cv2.CC_STAT_AREA] >= 48: keep[i] = True
    fg = keep[lab2].astype(np.uint8)
    bgzone = ~fg.astype(bool)

    # 4) alpha: solid core + soft 1px rim
    core = cv2.erode(fg, np.ones((3,3), np.uint8), iterations=1).astype(bool)
    rim = fg.astype(bool) & ~core
    alpha = core.astype(np.float32)
    a_rim = np.clip((dmax_s - 5.0) / 40.0, 0.06, 1.0)
    a_rim = np.where((sm.mean(axis=2) < 150) | (e > 20), 1.0, a_rim)
    alpha = np.where(rim, a_rim, alpha)

    dil = cv2.dilate(fg, np.ones((3,3), np.uint8), iterations=1).astype(bool)
    spill = dil & bgzone
    a_sp = np.clip((dmax_s - 8.0) / 46.0, 0.0, 0.6) * np.clip((e - 3.0) / 5.0, 0.0, 1.0)
    alpha = np.where(spill, a_sp, alpha)
    alpha = np.where(alpha < 0.06, 0.0, alpha)

    # 5) colour decontamination on partial pixels
    a3 = alpha[..., None]
    edge = ((alpha > 0.0) & (alpha < 0.97))[..., None]
    fgcol = np.where(edge, (img - (1.0 - a3) * bg) / np.maximum(a3, 0.25), img)
    fgcol = np.clip(fgcol, 0, 255)
    # 5b) manually protected rectangles (fix残留 pale-fabric leak): force opaque with raw colour
    if protect:
        tr = (alpha < 0.5).astype(np.uint8)
        ntr, tlab, tstats, _ = cv2.connectedComponentsWithStats(tr, connectivity=4)
        for i in range(1, ntr):
            x, y, w, h, area = tstats[i]
            inside = any(x >= x0 and y >= y0 and x + w <= x1 and y + h <= y1 for (x0, y0, x1, y1) in protect)
            if inside:
                m = tlab == i
                alpha[m] = 1.0
                fgcol[m] = img[m]
    outimg = np.dstack([fgcol, alpha * 255.0]).astype(np.uint8)
    outimg[alpha == 0] = [0, 0, 0, 0]
    Image.fromarray(outimg, 'RGBA').save(out)
    if debug:
        print(f'{path}: bg={bg.round(0)} T_FREE={T_FREE:.1f} T_HOLE={T_HOLE:.1f} opaque={(alpha>0.5).mean()*100:.1f}% hole={int(hole.sum())} filled={filled}')
    return outimg

if __name__ == '__main__':
    prot = None
    for a in sys.argv:
        if a.startswith('--protect='):
            prot = [tuple(int(v) for v in r.split(',')) for r in a.split('=',1)[1].split(';') if r]
    ck = 13
    for a in sys.argv:
        if a.startswith('--close='): ck = int(a.split('=',1)[1])
    cutout(sys.argv[1], sys.argv[2], '--debug' in sys.argv, punch_holes=('--nohole' not in sys.argv), protect=prot, close_k=ck)
