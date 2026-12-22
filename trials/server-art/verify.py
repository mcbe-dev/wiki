"""Check the committed captures or all repeats in a supplied private directory."""
from pathlib import Path
import sys
from PIL import Image

public = Path(__file__).resolve().parents[2]/"static/img/design"
private = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def read(name):
    path = private/(name+".png") if private else public/("survey-"+name+".png")
    with Image.open(path) as im:
        assert im.size == (900, 473), path
        return im.convert("RGB")


for i in range(1, 4 if private else 2):
    for time, shaded in [("noon", (98,98,98)), ("midnight", (31,31,48))]:
        frame = read(time+str(i))
        assert [frame.getpixel((x,240)) for x in (238,375,512,649)] == [(106,)*3, shaded]*2
    for time, expected in [
        ("backmidnight", [[60,60,60,2,2,2,2,2], [60,46,31,31,17,11,2,2], [60,107,155,155,202,222,249,250]]),
        ("backnoon", [[192,192,192,5,8,7,8,5], [192,146,99,100,52,35,7,8], [192,206,221,221,235,241,250,250]]),
    ]:
        frame = read(time+str(i))
        reds = [[frame.getpixel((x,y))[0] for y in (213,221,230,238,247,255,264,272)]
                for x in (238,375,512,649)]
        assert reds == expected + [expected[-1]], (time,i,reds)
    for z, xs, y, expected in [
        ("0.5", [270,407,544,680], 191, [True]*4),
        ("-1.1", [308,416,524,632], 201, [False,True,True,False]),
        ("-3.5", [342,424,506,588], 209, [False]*4),
    ]:
        name = f"z{z}-{i}" if private else ("midnight1" if z=="0.5" else f"z{z}-2")
        frame = read(name)
        colors = [frame.getpixel((x,y)) for x in xs]
        assert [r>g>b for r,g,b in colors] == expected, (name,colors)
print("Capture checks passed")
for i in range(1, 4 if private else 2):
    frame = read(f"keys{i}" if private else "keys")
    rows = [[min(y for y in range(140,270) if max(frame.getpixel((x+dx,y)))>125)
             for dx in (-30,0,30)] for x in (245,382,518,655)]
    assert rows == [[246,247,247],[230,233,247],[196,193,179],[180,179,179]], rows
print("Track checks passed")
