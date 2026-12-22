"""Check Layer Lab frames and summarize PresentMon 2.6 CSVs. Requires Pillow."""
import csv
import itertools
import math
from pathlib import Path
from statistics import median
import sys
from PIL import Image


def read_image(path):
    with Image.open(path) as im:
        assert im.size == (960, 505), path
        return im.convert("RGB")


def markers(path, color):
    im = read_image(path)
    # Contiguous x runs, excluding headers and gold baseline bars
    cols = {}
    for y in range(150, 303 if color == "gold" else 320):
        for x in range(960):
            r, g, b = im.getpixel((x, y))
            if (r > 150 and g > 100 and b < 70) if color == "gold" else (b > 140 and g > 90 and r < 70):
                cols.setdefault(x, []).append(y)
    groups = []
    for x in sorted(cols):
        if not groups or x > groups[-1][-1]+1:
            groups.append([])
        groups[-1].append(x)
    return [(round(median(xs)), round(median([y for x in xs for y in cols[x]]))) for xs in groups]


def poses(root, n):
    weights = markers(root/f"lab-weights-{n}.png", "gold")
    assert len(weights) == 16, weights
    small, big = weights[::2], weights[1::2]
    unit = (big[0][1]-big[1][1])/8
    shifts = [round(8+(big[0][1]-y)/unit) for x,y in big]
    print(n, shifts, [y for x,y in small])
    assert shifts == [8,16,24,16,16,8,16,12]
    assert all(abs(y-(293 if i==1 else 266)) <= 2 for i,(_,y) in enumerate(small))
    motion(root,n,False)


def motion(root,n,spin):
    prefix = "bone" if spin else "lab"
    modes = ["local","lift","turn","home"]
    if spin:
        modes.extend(["spin","reset"])
    for mode in modes:
        path = root/f"{prefix}-{mode}-{n}.png"
        gold = markers(path, "gold")
        blue = markers(path, "blue")
        print(mode, gold, blue)
        assert len(gold)==3 and len(blue)==6
        for i,(x,y) in enumerate(gold):
            turned = mode in ("turn","spin")
            raised = mode in ("turn","lift")
            bx,by = blue[2*i+int(not turned)]
            tab = blue[2*i+int(turned)]
            assert abs(tab[0]-bx-(14 if turned else -14)) <= 3
            assert abs(bx-(260+220*i)) <= 3
            assert abs(by-(218 if raised else 300)) <= 2
            assert abs(x-bx-(35 if turned and (spin or i) else -35)) <= 3
            assert abs(y-(183 if raised and (spin or i) else 265)) <= 2


def performance(root):
    results = []
    for perm in itertools.permutations("124"):
        order = "".join(perm)
        for k in perm:
            path = root/f"perf-{order}-{k}.csv"
            frame = read_image(path.with_suffix(".png"))
            green = median(frame.getpixel((47+round(x*55.1),42+round(y*55.1)))[1]
                           for x in range(16) for y in range(8))
            assert abs(green-{"1":58,"2":93,"4":136}[k]) < 5, path
            assert frame.getchannel("R").crop((40,35,920,473)).getextrema()[1] < 80, path
            with path.open(encoding="utf-8-sig") as file:
                rows = list(csv.DictReader(file))
            assert len({r["SwapChainAddress"] for r in rows}) == 1
            assert all(r["Application"]=="Minecraft.Windows.exe" and r["SyncInterval"]=="1" for r in rows)
            assert float(rows[-1]["TimeInMs"]) > 4800
            intervals = sorted(float(r["MsBetweenPresents"]) for r in rows)
            busy = [float(r["MsGPUBusy"]) for r in rows if r["MsGPUBusy"]!="NA"]
            results.append([order,k,green,len(rows),len(busy),median(busy),median(intervals),
                            intervals[math.ceil(.95*len(rows))-1]])
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow("order layers green frames valid_busy gpu_busy_ms interval_ms p95_interval_ms".split())
    for row in results:
        writer.writerow(row[:5]+[round(v,6) for v in row[5:]])


if __name__ == "__main__":
    root = Path(sys.argv[1])
    if sys.argv[2:] == ["perf"]:
        performance(root)
    elif sys.argv[2:] == ["spin"]:
        for n in range(1,4):
            motion(root,n,True)
    else:
        for n in sys.argv[2:] or ["1","2","5"]:
            poses(root,n)
