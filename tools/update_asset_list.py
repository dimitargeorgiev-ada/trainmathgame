"""List assets visibly/audibly used by current scenes, not every bundled file.

Keep the audited UI roles below in sync with game.js, including conditional
icons and tutorial/result rows. Loading an asset alone does not count as use.
"""
import csv
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

USED_ICONS = {
    'abacus', 'alarm', 'blue', 'book', 'bulb', 'check', 'coin', 'cross',
    'door', 'flag', 'gear', 'home', 'horn', 'locomotive', 'lock', 'mute',
    'pause', 'star', 'station', 'stopwatch', 'ticket', 'track', 'train',
    'trophy', 'volume', 'warn',
}


def used_asset_paths():
    config = (ROOT / 'script/config.js').read_text()
    levels = (ROOT / 'script/levels.js').read_text()
    emoji_block = config.split('const EMOJI = {', 1)[1].split('};', 1)[0]
    emoji = dict(re.findall(r'(\w+):\s*"([A-F0-9]+)"', emoji_block))
    art_block = config.split('const ART = {', 1)[1].split('};', 1)[0]
    art = dict(re.findall(r'(\w+):\s*\{\s*file:\s*"([^"]+)"', art_block))
    fleet = levels.split('const TRAINS = [', 1)[1].split('];', 1)[0]
    train_art = set(re.findall(r'\b(?:art|carArt):\s*"([^"]+)"', fleet))
    used_art = train_art | {'atmosphere', 'landscape', 'ballast', 'station'}
    paths = {ROOT / 'assets/emoji' / (emoji[name] + '.png') for name in USED_ICONS}
    paths.update(ROOT / 'assets/art' / art[name] for name in used_art)
    # Browser favicon is used even independently of the in-canvas menu icon.
    host = (ROOT / 'index.html').read_text()
    paths.update(ROOT / p for p in re.findall(r'href="(assets/[^"]+\.png)"', host))
    for train in re.findall(r'\bid:\s*"([^"]+)"', fleet):
        for effect in ['accelerate', 'doors_open', 'doors_close', 'horn']:
            paths.add(ROOT / 'assets/audio' / f'{train}_{effect}.ogg')
        if train == 'class465':
            paths.add(ROOT / 'assets/audio/class465_decelerate.ogg')
    paths.add(ROOT / 'script/lib/kaplay.js')
    return sorted(paths)


def main():
    manifest = ROOT / 'ASSETS.csv'
    with manifest.open(newline='') as stream:
        existing = {row['file name']: row for row in csv.DictReader(stream)}
    audio700 = {
        'class700_accelerate.ogg': 'd/dc/717accelerate.ogg',
        'class700_doors_open.ogg': 'a/ac/Dcity_doors_open.ogg',
        'class700_doors_close.ogg': 'd/d4/707_close.ogg',
        'class700_horn.ogg': '0/09/DesiroCityHorn.ogg',
    }
    paths = used_asset_paths()
    reference_sources = {
        'class375_se_refurb.png': 'Southeastern_Class_375-6_SE_Refurb.png',
        'class465.png': 'Southeastern_Class_465.png',
        'class700_0.png': 'Thameslink_Class_700-0.png',
    }
    rows = []
    for path in paths:
        relative = path.relative_to(ROOT).as_posix()
        old = existing.get(relative, existing.get(path.name, {}))
        source = old.get('source URL', 'n/a (included project source)')
        licence = old.get('licence', 'Original project source code; no explicit public licence declared')
        notes = old.get('notes', 'Asset generation/import utility')
        if path.name in audio700:
            source = 'https://static.wikia.nocookie.net/scr-unofficial-main/images/' + audio700[path.name]
            licence = 'Unverified SCR Wiki audio rights'
            notes = 'Shared Desiro City clip; see assets/audio/SOURCES.md'
        if path.name in reference_sources:
            source = 'https://commons.wikimedia.org/wiki/File:' + reference_sources[path.name]
            licence = 'CC BY-SA 4.0'
            notes = 'WestRail642fan; original full-unit diagram; see tools/reference/ATTRIBUTION.md'
        if path.name in ['train_heritage.png', 'rail_car_cep.png']:
            notes += '; legacy asset retained on disk; removed from playable fleet'
        if path.name.startswith('signal_lamp_'):
            notes += '; legacy asset; routes currently have no signals'
        if path.name == 'steam.png':
            notes = 'Legacy vapour sprite; hidden during current electric-train gameplay'
        dimensions = 'n/a'
        if path.suffix == '.png':
            with Image.open(path) as image:
                dimensions = f'{image.width}x{image.height}'
        rows.append([relative, source, path.stat().st_size, dimensions, licence, notes])
    with manifest.open('w', newline='') as stream:
        writer = csv.writer(stream)
        writer.writerow(['file name', 'source URL', 'file size (bytes)', 'pixel dimensions', 'licence', 'notes'])
        writer.writerows(rows)
    print(f'Updated {manifest.name}: {len(rows)} file entries')


if __name__ == '__main__':
    main()
