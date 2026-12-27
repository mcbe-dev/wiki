#!/usr/bin/env python3
"""Builds the behavior and the resource pack from fluids/*/fluid.json. Usage: python3 tools/build.py [output folder]
Without a folder the packs beside fluids/ are written again; bp/scripts keeps the files that are written by hand."""
import itertools, json, math, os, shutil, sys, uuid
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT
SCRIPTS = ['main.js', 'engine.js', 'look.js', 'bucket.js', 'inside.js']
VERSION = [1, 3, 0]
FLAT = 8            # the models are this many times too flat and stretched by the block, so that turning shears them
PER_MODEL = 64      # bone_visibility takes no more entries
CORNERS = ['nw', 'ne', 'se', 'sw']
SIDES = ['north', 'east', 'south', 'west']      # side i runs from corner i to corner i + 1
COVERED = 'covered'

# ---------------------------------------------------------------- shapes
def corner(own, a, b, diagonal):
    """The same as in scripts/look.js."""
    if a >= 9 or b >= 9: return 9
    if not (a > 0 or b > 0): diagonal = -1
    if diagonal >= 9: return 9
    cells = [(h, 0 if h < 0 else 10 if h >= 7.2 else 1) for h in (own, a, b, diagonal)]
    return int(sum(h * w for h, w in cells) / sum(w for _, w in cells) + 0.5)

turned = lambda c, t: tuple(c[(i + t) % 4] for i in range(4))
canonical = lambda c: min(turned(c, t) for t in range(4))

def find_shapes(decay):
    """Shapes at rest with the heights they occur at. Steeper ones only show up for a moment; the scripts take the nearest shape for those."""
    heights = list(range(8, 0, -decay))
    cells = [-1, 0, 9] + heights
    fits = lambda a, b: a <= 0 or b <= 0 or abs(min(a, 8) - min(b, 8)) <= decay
    found = {}
    for own in heights:
        near = [k for k in cells if fits(own, k)]
        at = {(a, b): frozenset(corner(own, a, b, d) for d in cells if fits(d, a) and fits(d, b)) for a in near for b in near}
        choices = {(at[n, w], at[n, e], at[s, e], at[s, w]) for n, e, s, w in itertools.product(near, repeat=4)}
        for c in {c for choice in choices for c in itertools.product(*choice)}: found.setdefault(canonical(c), set()).add(own)
    return found

# ---------------------------------------------------------------- models
px = lambda h: 16 * h / 9
flat = lambda y: 8 + (y - 8) / FLAT

def plane(middle, east, south, direction, keep=None):
    """A surface with the height `middle` at the centre that rises to the east and the south. `keep`: the corner whose half is drawn."""
    # The game takes models up to 30 pixels high, and the hidden half of the steepest folds reaches a little higher
    fit = min(1, 16.8 / max(abs(east) + abs(south), 1))
    east, south = east * fit, south * fit
    ax, az = (math.degrees(math.atan(px(r) / FLAT / 16)) for r in (south, east))
    lx, lz, y = 8 / math.cos(math.radians(az)), 8 / math.cos(math.radians(ax)), flat(px(middle))
    quarter = 0 if direction is None else direction // 2
    kind = 'still' if direction is None else 'diagonal' if direction % 2 else 'flow'
    material = kind if keep is None else f'{kind}_{CORNERS[(CORNERS.index(keep) - quarter) % 4]}'
    up = {'uv': [16, 16], 'uv_size': [-16, -16], 'material_instance': material}
    down = {'uv': [16, 0], 'uv_size': [-16, 16], 'material_instance': material}
    if quarter: up['uv_rotation'], down['uv_rotation'] = quarter * 90, (4 - quarter) * 90
    cube = {'origin': [-lx, y, -lz], 'size': [2 * lx, 0, 2 * lz], 'uv': {'up': up, 'down': down}}
    if east or south: cube.update(pivot=[0, y, 0], rotation=[ax, 0, az])
    return cube

def surface(c):
    nw, ne, se, sw = c
    east, south = ne + se - nw - sw, se + sw - nw - ne
    # eighths of a turn from north, clockwise, of the way down
    direction = None if east == south == 0 else round(math.degrees(math.atan2(-east, south)) / 45) % 8
    if nw + se == ne + sw: return [plane((nw + se) / 2, ne - nw, sw - nw, direction)]
    if nw + se < ne + sw:       # the fold is a valley
        return [plane((nw + se) / 2, ne - nw, se - ne, direction, 'ne'), plane((nw + se) / 2, se - sw, sw - nw, direction, 'sw')]
    return [plane((ne + sw) / 2, ne - nw, sw - nw, direction, 'nw'), plane((ne + sw) / 2, se - sw, se - ne, direction, 'se')]

def wall(side, low, high, uv):
    y, h = flat(px(low)), flat(px(high)) - flat(px(low))
    at = {'north': ([-8, y, -8], [16, h, 0]), 'south': ([-8, y, 8], [16, h, 0]), 'east': ([-8, y, -8], [0, h, 16]), 'west': ([8, y, -8], [0, h, 16])}[side]
    return {'origin': at[0], 'size': at[1], 'uv': {side: uv}}

def make_bone(shape):
    """The cubes of a shape and the culling rules for those between two cells."""
    is_covered = shape == COVERED
    c = (9,) * 4 if is_covered else shape
    y = flat(0.01)
    cubes = [{'origin': [-8, y, -8], 'size': [16, 0, 16], 'uv': {'down': {'uv': [0, 0], 'uv_size': [16, 16], 'material_instance': 'still'}}}]
    hidden = [(0, 'down')]
    for i, side in enumerate(SIDES):
        a, b = c[i], c[(i + 1) % 4]
        if min(a, b) > 0:       # upside down, so that the picture moves down
            hidden.append((len(cubes), side))
            cubes.append(wall(side, 0, min(a, b), {'uv': [0, px(min(a, b))], 'uv_size': [16, -px(min(a, b))], 'material_instance': 'flow'}))
        if a != b:
            hidden.append((len(cubes), side))
            cubes.append(wall(side, min(a, b), max(a, b), {'uv': [0, 0], 'uv_size': [16, 16], 'material_instance': f"edge_{abs(a - b)}_{'right' if a > b else 'left'}"}))
    if not is_covered: cubes += surface(c)
    return cubes, hidden

# ---------------------------------------------------------------- pictures
class Picture:
    """A strip of square frames, all repeating in every direction."""
    def __init__(self, path):
        image = Image.open(path).convert('RGBA')
        self.size = image.width
        assert image.height % image.width == 0, f'{path}: the frames have to be squares, one below the other'
        self.frames = [image.crop((0, i * self.size, self.size, (i + 1) * self.size)).load() for i in range(image.height // self.size)]
        self.is_clear = image.getextrema()[3][0] < 255
    def scroll(self):
        """A single frame moves down by itself."""
        if len(self.frames) == 1:
            still, n = self.frames[0], self.size
            self.frames = [{(x, y): still[x, (y - i) % n] for x in range(n) for y in range(n)} for i in range(n)]
        return self
    def draw(self, size, place, keep=lambda u, v: True):
        """`place` gives the point of the picture for a point of the result, both from 0 to 1."""
        result = Image.new('RGBA', (size, size * len(self.frames))); out = result.load(); n = self.size
        for y in range(size):
            for x in range(size):
                u, v = (x + 0.5) / size, (y + 0.5) / size
                a, b = place(u, v); at = (int(a % 1 * n) % n, int(b % 1 * n) % n); is_kept = keep(u, v)
                for i, frame in enumerate(self.frames):
                    r, g, b_, alpha = frame[at]
                    out[x, y + i * size] = (r, g, b_, alpha if is_kept else 0)
        return result

HALVES = {'nw': lambda u, v, more=0: u + v < 1 + more, 'se': lambda u, v, more=0: u + v >= 1 - more, 'ne': lambda u, v, more=0: v < u + more, 'sw': lambda u, v, more=0: v >= u - more}
def make_pictures(still, flow, is_clear):
    """Everything that a fluid is drawn with. The flow moves to the north, the diagonal to the north-east."""
    ways = {'still': (still, lambda u, v: (u, v), still.size), 'flow': (flow, lambda u, v: (u, -v), flow.size), 'diagonal': (flow, lambda u, v: (u + v, u - v), 2 * flow.size)}
    pictures = {}
    for name, (source, place, size) in ways.items():
        pictures[name] = (source, source.draw(size, place))
        # Two halves of an opaque fluid overlap by a pixel, or the ground shines through the fold here and there
        for c, half in HALVES.items(): pictures[f'{name}_{c}'] = (source, source.draw(max(size, 32), place, half if is_clear else lambda u, v, half=half, more=1.1 / max(size, 32): half(u, v, more)))
    for rise in range(1, 10):
        for name, half in (('left', HALVES['sw']), ('right', HALVES['se'])):
            pictures[f'edge_{rise}_{name}'] = (flow, flow.draw(32, lambda u, v: (u, v * rise / 9), half))
    return pictures

BUCKET = ['................', '.....######.....', '...##oooooo##...', '..#oooooooooo#..', '..#oooooooooo#..', '..###oooooo###..', '..#LM######Dm#..', '..#LLLLMMmDDm#..',
          '..#LLWLMMmDDM#..', '..#MLWLMMmDDM#..', '..#DLWLMMmDDm#..', '...#LLLMMmDm#...', '...#MLLMmmDm#...', '....#MLMmDm#....', '.....######.....', '................']
def make_bucket(still):
    colors = {'#': (53, 53, 53, 255), '.': (0, 0, 0, 0), 'D': (114, 114, 114, 255), 'L': (216, 216, 216, 255), 'M': (168, 168, 168, 255), 'W': (255, 255, 255, 255), 'm': (150, 150, 150, 255)}
    image = Image.new('RGBA', (16, 16)); n = still.size
    for y, row in enumerate(BUCKET):
        for x, c in enumerate(row): image.putpixel((x, y), (*still.frames[0][x * n // 16, y * n // 16][:3], 255) if c == 'o' else colors[c])
    return image

# ---------------------------------------------------------------- files
def rounded(value):
    if isinstance(value, float): return round(value, 5)
    if isinstance(value, (list, tuple)): return [rounded(v) for v in value]
    if isinstance(value, dict): return {k: rounded(v) for k, v in value.items()}
    return value
def write(path, data, indent=None):
    path = os.path.join(OUT, path); os.makedirs(os.path.dirname(path), exist_ok=True)
    if isinstance(data, Image.Image): return data.save(path)
    with open(path, 'w', encoding='utf-8') as file: file.write(data if isinstance(data, str) else json.dumps(rounded(data), ensure_ascii=False, indent=indent, separators=None if indent else (',', ':')))

def read_fluids():
    folder = os.path.join(ROOT, 'fluids'); fluids = []
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name, 'fluid.json')
        if not os.path.exists(path): continue
        with open(path, encoding='utf-8') as file: data = json.load(file)
        unknown = set(data) - {'id', 'name', 'ticks', 'decay', 'slopeSearch', 'isRenewable', 'light', 'ticksPerFrame', 'stillTicksPerFrame', 'reactions', 'inside'}
        assert not unknown, f'{path}: unknown settings {sorted(unknown)}'
        assert 1 <= data.get('decay', 1) <= 7 and data.get('ticks', 5) >= 1, f'{path}: decay goes from 1 to 7, ticks from 1'
        still, flow = Picture(os.path.join(folder, name, 'still.png')), Picture(os.path.join(folder, name, 'flow.png')).scroll()
        bucket = os.path.join(folder, name, 'bucket.png')
        fluids.append({'ticks': 5, 'decay': 1, 'slopeSearch': 4, 'isRenewable': True, 'light': 0, 'ticksPerFrame': 2, 'stillTicksPerFrame': 2, 'reactions': [], **data, 'key': data['id'].replace(':', '_'), 'still': still, 'flow': flow, 'bucket': Image.open(bucket).convert('RGBA') if os.path.exists(bucket) else None})
    assert len({f['id'] for f in fluids}) == len(fluids), 'two fluids have the same id'
    return fluids

def to_inside(inside, where, still):
    unknown = set(inside) - {'fog', 'damage', 'current', 'sink', 'isExtinguishing'}
    assert not unknown, f'{where}: "inside" has unknown settings {sorted(unknown)}'
    colors = [still.frames[0][x, y][:3] for x in range(still.size) for y in range(still.size)]
    average = '#' + ''.join(f'{round(sum(c[i] for c in colors) / len(colors) * 0.8):02x}' for i in range(3))
    return {'fog': average, 'damage': 0, 'current': 1, 'sink': 1, 'isExtinguishing': False, **inside}

def to_reaction(reaction, where):
    unknown = set(reaction) - {'with', 'from', 'self', 'other', 'sound'}
    assert not unknown and 'with' in reaction, f'{where}: a reaction has "with" and may have "from", "self", "other", "sound"; found {sorted(reaction)}'
    both = lambda v: None if v is None else {'source': v, 'flowing': v} if isinstance(v, str) else v
    others, sides = reaction['with'], reaction.get('from', ['side', 'above', 'below'])
    others, sides = [others] if isinstance(others, str) else others, [sides] if isinstance(sides, str) else sides
    assert set(sides) <= {'side', 'above', 'below'}, f'{where}: "from" takes "side", "above" and "below"'
    if 'minecraft:water' in others: others = others + ['minecraft:flowing_water']
    if 'minecraft:lava' in others: others = others + ['minecraft:flowing_lava']
    return {k: v for k, v in {'others': others, 'from': sides, 'self': both(reaction.get('self')), 'other': both(reaction.get('other')), 'sound': reaction.get('sound')}.items() if v is not None}

state = lambda name: f"q.block_state('fluid:{name}')"
def main():
    fluids = read_fluids()
    scripts = {}
    for name in SCRIPTS:
        with open(os.path.join(ROOT, 'bp', 'scripts', name), encoding='utf-8') as file: scripts[name] = file.read()
    if OUT != ROOT and os.path.exists(OUT): assert os.path.isdir(OUT) and set(os.listdir(OUT)) <= {'bp', 'rp'}, f'{OUT} holds other files'
    for pack in ('bp', 'rp'): shutil.rmtree(os.path.join(OUT, pack), ignore_errors=True)
    for name, text in scripts.items(): write(f'bp/scripts/{name}', text)
    by_decay = {f['decay']: find_shapes(f['decay']) for f in fluids}
    # Shapes that few fluids need come last, so that a fluid uses as few models as possible
    users = {}
    for decay, shapes in by_decay.items():
        for shape in shapes: users.setdefault(shape, set()).add(decay)
    full = (8, 8, 8, 8)
    groups = {}
    for shape in sorted(users): groups.setdefault(tuple(sorted(users[shape])), []).append(shape)
    order = [COVERED, full]
    for key in sorted(groups, key=lambda k: (-len(k), k)): order += [s for s in groups[key] if s != full]
    models = [order[i:i + PER_MODEL] for i in range(0, len(order), PER_MODEL)]
    geometries = []
    for m, shapes in enumerate(models):
        bones, rules = [], []
        for b, shape in enumerate(shapes):
            cubes, hidden = make_bone(shape)
            bones.append({'name': f's{b}', 'pivot': [0, 0, 0], 'cubes': cubes})
            rules += [{'direction': side, 'condition': 'same_block', 'geometry_part': {'bone': f's{b}', 'cube': cube, 'face': side}} for cube, side in hidden]
        geometries.append({'description': {'identifier': f'geometry.fluid_{m}', 'texture_width': 16, 'texture_height': 16}, 'bones': bones})
        write(f'rp/block_culling/fluid_{m}.json', {'format_version': '1.21.80', 'minecraft:block_culling_rules': {'description': {'identifier': f'fluid:model_{m}'}, 'rules': rules}})
    write('rp/models/blocks/fluid.geo.json', {'format_version': '1.21.0', 'minecraft:geometry': geometries})

    settings, terrain, items, flipbooks, langs, block_sounds = [], {}, {}, [], {'en_US': [], 'ko_KR': []}, {}
    for f in fluids:
        heights_of = by_decay[f['decay']]
        looks_of = []       # by model: (bone, shape number, role: 0 source, 1 flowing, 2 falling, bits of the depths that flow in this shape)
        for m, shapes in enumerate(models):
            looks = []
            for b, shape in enumerate(shapes):
                index = m * PER_MODEL + b
                if shape == COVERED: looks.append((b, index, None, 0))
                else:
                    owns = heights_of.get(shape, ())
                    flowing = sum(1 << (8 - own) for own in owns if own < 8)
                    looks += [(b, index, role, flowing) for role, fits in enumerate((8 in owns, flowing, 8 in owns)) if fits]
            if looks: looks_of.append((m, looks))
        models_used, numbered, covered, first, look = [], [], None, None, 0
        count = sum(len(looks) for _, looks in looks_of)
        sizes = min((s for s in itertools.product(range(1, 17), repeat=3) if math.prod(s) >= count and s[0] <= s[1] <= s[2]), key=math.prod)
        number = f"({state('high')} * {sizes[1] * sizes[2]} + {state('middle')} * {sizes[2]} + {state('low')})"
        within = lambda lo, hi: f'{number} == {lo}' if lo == hi else f'{number} >= {lo} && {number} <= {hi}'
        for m, looks in looks_of:
            ranges, start = {}, look
            for b, index, role, flowing in looks:
                ranges.setdefault(b, [look, look])[1] = look
                if role is None: covered = look
                else:
                    numbered.append([look, index, role] + [flowing] * (role == 1))
                    if order[index] == full and role == 0: first = look
                look += 1
            visible = {f's{b}': within(*ranges[b]) if b in ranges else '0' for b in range(len(models[m]))}
            models_used.append((within(start, look - 1), {'identifier': f'geometry.fluid_{m}', 'culling': f'fluid:model_{m}', 'bone_visibility': visible}))
        assert look <= 4096, f"{f['id']}: too many looks"
        # The first value of each state makes up the look of a block that was just placed: a full source
        rotate = lambda count, v: list(range(v, count)) + list(range(v))
        states = {'fluid:high': rotate(sizes[0], first // (sizes[1] * sizes[2])), 'fluid:middle': rotate(sizes[1], first // sizes[2] % sizes[1]), 'fluid:low': rotate(sizes[2], first % sizes[2]), 'fluid:turn': [0, 1, 2, 3]}
        is_clear = f['still'].is_clear or f['flow'].is_clear
        pictures = make_pictures(f['still'], f['flow'], is_clear)
        for name, (source, image) in pictures.items():
            texture = f"{f['key']}_{name}"
            write(f"rp/textures/fluids/{f['key']}/{name}.png", image)
            terrain[texture] = {'textures': f"textures/fluids/{f['key']}/{name}"}
            if len(source.frames) > 1: flipbooks.append({'flipbook_texture': f"textures/fluids/{f['key']}/{name}", 'atlas_tile': texture, 'ticks_per_frame': f['stillTicksPerFrame' if source is f['still'] else 'ticksPerFrame']})
        material = lambda name: {'texture': f"{f['key']}_{name}", 'render_method': 'blend' if is_clear else 'alpha_test_single_sided', 'ambient_occlusion': 0.0, 'face_dimming': False}
        turn = lambda t: {'minecraft:transformation': {'rotation': [0, -90 * t, 0], 'scale': [1, FLAT, 1]}}
        write(f"bp/blocks/{f['key']}.json", {'format_version': '1.26.70', 'minecraft:block': {
            'description': {'identifier': f['id'], 'menu_category': {'category': 'nature'}, 'states': states},
            'components': {
                'minecraft:geometry': models_used[0][1], 'minecraft:material_instances': {'*': material('still'), **{name: material(name) for name in pictures}}, **turn(0),
                'minecraft:collision_box': False, 'minecraft:selection_box': False, 'minecraft:light_dampening': 0, **({'minecraft:light_emission': f['light']} if f['light'] else {}),
                'minecraft:destructible_by_mining': False, 'minecraft:destructible_by_explosion': {'explosion_resistance': 100}, 'minecraft:replaceable': {}, 'minecraft:movable': {'movement_type': 'popped'},
                'minecraft:loot': 'loot_tables/fluid_empty.json',
                'minecraft:liquid_detection': {'detection_rules': [{'liquid_type': 'water', 'can_contain_liquid': False, 'on_liquid_touches': 'blocking'}]},
                'minecraft:neighbor_change': {'neighbor_directions': ['all']}, 'fluid:flow': {},
            },
            'permutations': [{'condition': condition, 'components': {'minecraft:geometry': model}} for condition, model in models_used]
                          + [{'condition': f"{state('turn')} == {t}", 'components': turn(t)} for t in (1, 2, 3)]}})
        write(f"bp/items/{f['key']}_bucket.json", {'format_version': '1.21.90', 'minecraft:item': {'description': {'identifier': f"{f['id']}_bucket", 'menu_category': {'category': 'equipment'}},
            'components': {'minecraft:icon': f"{f['key']}_bucket", 'minecraft:max_stack_size': 1, 'minecraft:use_modifiers': {'use_duration': 0, 'movement_modifier': 1}, 'minecraft:block_placer': {'block': f['id']}}}})
        write(f"rp/textures/items/{f['key']}_bucket.png", f['bucket'] or make_bucket(f['still']))
        items[f"{f['key']}_bucket"] = {'textures': f"textures/items/{f['key']}_bucket"}
        name = f.get('name', f['id']); name = {'en_US': name, 'ko_KR': name} if isinstance(name, str) else name
        langs['en_US'] += [f"tile.{f['id']}.name={name['en_US']}", f"item.{f['id']}_bucket={name['en_US']} Bucket"]
        langs['ko_KR'] += [f"tile.{f['id']}.name={name.get('ko_KR', name['en_US'])}", f"item.{f['id']}_bucket={name.get('ko_KR', name['en_US'])} 양동이"]
        inside = to_inside(f.get('inside', {}), f['id'], f['still'])
        if inside['fog']:
            air = {'fog_start': 0.0, 'fog_end': 6.0 if is_clear else 2.0, 'fog_color': inside['fog'], 'render_distance_type': 'fixed'}
            write(f"rp/fogs/{f['key']}.json", {'format_version': '1.16.100', 'minecraft:fog_settings': {'description': {'identifier': f"{f['id']}_fog"}, 'distance': {'air': air, 'weather': air}}}, 1)
            inside['fog'] = f"{f['id']}_fog"
        else: del inside['fog']
        settings.append({k: f[k] for k in ('id', 'ticks', 'decay', 'slopeSearch', 'isRenewable')} | {'reactions': [to_reaction(r, f['id']) for r in f['reactions']], 'inside': inside, 'covered': covered, 'sizes': sizes, 'looks': numbered})
        count = math.prod(len(v) for v in states.values())
        print(f"{f['id']}: {len(heights_of)} shapes, {len(models_used)} models, {count} block permutations")
    print(f'{len(geometries)} models in all')
    write('rp/textures/terrain_texture.json', {'resource_pack_name': 'fluid', 'texture_name': 'atlas.terrain', 'texture_data': terrain}, 1)
    write('rp/textures/item_texture.json', {'resource_pack_name': 'fluid', 'texture_name': 'atlas.items', 'texture_data': items}, 1)
    write('rp/textures/flipbook_textures.json', flipbooks, 1)
    for language, lines in langs.items(): write(f'rp/texts/{language}.lang', '\n'.join(lines) + '\n')
    write('rp/texts/languages.json', list(langs))
    write('bp/loot_tables/fluid_empty.json', {'pools': []})
    write('bp/scripts/shapes.js', f"// Written by tools/build.py: the corner heights nw, ne, se, sw\nexport const SHAPES = {json.dumps([[9] * 4 if s == COVERED else s for s in order], separators=(',', ':'))};\n")
    write('bp/scripts/fluids.js', f"// Written by tools/build.py\nexport const FLUIDS = {json.dumps(settings, separators=(',', ':'))};\n")
    ids = {n: str(uuid.uuid5(uuid.NAMESPACE_URL, f'fluid-template/{n}/' + ','.join(f['id'] for f in fluids))) for n in ('bp', 'rp', 'data', 'script', 'resources')}
    number = '.'.join(map(str, VERSION))
    head = lambda pack: {'name': f'[mcbe-dev-wiki]custom-fluid-{pack}_v{number}', 'description': f'v{number} - Fluids that flow like water', 'uuid': ids[pack], 'version': VERSION, 'min_engine_version': [1, 26, 70]}
    write('bp/manifest.json', {'format_version': 2, 'header': head('bp'), 'modules': [{'type': 'data', 'uuid': ids['data'], 'version': VERSION}, {'type': 'script', 'language': 'javascript', 'entry': 'scripts/main.js', 'uuid': ids['script'], 'version': VERSION}],
        'dependencies': [{'module_name': '@minecraft/server', 'version': '2.12.0'}, {'uuid': ids['rp'], 'version': VERSION}]}, 1)
    write('rp/manifest.json', {'format_version': 2, 'header': head('rp'), 'modules': [{'type': 'resources', 'uuid': ids['resources'], 'version': VERSION}]}, 1)

if __name__ == '__main__': main()
