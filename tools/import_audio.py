"""Download the SCR Wiki sound sets. Source names are retained in the manifest.
See assets/audio/SOURCES.md for identification and rights information.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
FILES = {
    'class375_accelerate.ogg': '5/50/333%2C357_up.ogg',
    'class375_doors_open.ogg': 'e/e1/377%2C379%2C387dooropen.ogg',
    'class375_doors_close.ogg': 'e/e3/377_close.ogg',
    'class375_horn.ogg': 'd/d4/Electrostar_horn.ogg',
    'class465_accelerate.ogg': 'd/da/465_Power.ogg',
    'class465_decelerate.ogg': 'e/ed/465_Deccelerate.ogg',
    'class465_doors_open.ogg': '5/5d/465_open.ogg',
    'class465_doors_close.ogg': '9/99/465_close.ogg',
    'class465_horn.ogg': '4/46/380_horn.ogg',
}


def download(item):
    filename, source = item
    url = 'https://static.wikia.nocookie.net/scr-unofficial-main/images/' + source
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Referer': 'https://scr.fandom.com/'})
    with urlopen(request, timeout=30) as response:
        data = response.read()
    if not data.startswith(b'OggS'):
        raise ValueError('Not an OGG recording: ' + filename)
    (ROOT / 'assets' / 'audio' / filename).write_bytes(data)
    return filename, len(data)


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:
        for filename, size in pool.map(download, FILES.items()):
            print(filename, size)
