"""Verify representative wiki captures or a local directory with all three repeats."""
from pathlib import Path
import sys
from PIL import Image

private = Path(sys.argv[1]) if len(sys.argv) > 1 else None
public = Path(__file__).resolve().parents[2]/"static/img/design"


def read(name):
    p = private/(name+".png") if private else public/("contact-"+name+".png")
    with Image.open(p) as img:
        assert img.size == (960,505), p
        return img.convert("RGB")


cyan = (0,255,255)
orange = (255,89,0)
for i in range(1,4 if private else 2):
    mid = read(f"stoneMid{i}")
    end = read(f"stoneEnd{i}")
    assert mid.getpixel((292,244)) == (255,255,255)
    assert mid.getpixel((312,244)) != orange
    assert end.getpixel((312,244)) == orange and end.getpixel((187,383)) == orange
    for frame in (mid,end):
        for x in (272,397,522,647):
            assert frame.getpixel((x,244)) == cyan
        for x in (437,562,687,812):
            assert frame.getpixel((x,244)) == orange
        assert frame.getpixel((772,244)) != cyan
    shared = read(f"shared{i}")
    for x in (186,421,539):
        assert 130 <= shared.getpixel((x,244))[1] <= 133
    for x in (292,417,542,667):
        assert 130 <= shared.getpixel((x,218))[1] <= 133
    assert shared.getpixel((792,218))[1] == 193
    assert shared.getpixel((167,218))[1] < 20
    for x in (303,656,774):
        assert shared.getpixel((x,244))[1] < 20

for name,y in [("stoneEnd1",237),("glassEnd",237),("oak_slabEnd",268),("oak_fenceEnd",206)]:
    frame = read(name)
    assert next(row for row in range(180,300) if frame.getpixel((397,row)) == cyan) == y
top = read("top")
for x,y in [(417,224),(413,252),(542,224),(547,252)]:
    r,g,b = top.getpixel((x,y))
    assert min(g,b) - r > 80
print("Particle marker checks passed")


def marker_centers(frame, color, row):
    # Require a substantial solid interior. Adjacent impact and expiry marks
    # can touch on the wall, so segment the two colors independently.
    from itertools import groupby
    segments = groupby(range(frame.width), lambda x: frame.getpixel((x,row)) == color)
    runs = [list(xs) for match,xs in segments if match]
    return [(xs[0]+xs[-1])/2 for xs in runs if len(xs) >= 10]


for i in range(1,4 if private else 2):
    for mode in ("floor","fast","slide","wall","glide"):
        frame = read(f"angle-{mode}{i}")
        wall = mode in ("wall","glide")
        row = 175 if wall else 244
        # Fixed projected lane centers for the two depth planes.
        centers = [480 + (lane-2.5)*(104.5 if wall else 125) for lane in range(6)]
        for color, count in [(orange,6),(cyan,5 if mode=="fast" else 2)]:
            xs = marker_centers(frame,color,row)
            assert len(xs)==count, (mode,i,color,xs)
            for x,cx in zip(xs,centers):
                assert abs(x-cx)<35, (mode,i,x,cx)
print("Incidence marker checks passed")
