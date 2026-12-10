"""Import credited Wikimedia side elevations; retain source images locally.

Derived artwork: WestRail642fan, CC BY-SA 4.0.
https://creativecommons.org/licenses/by-sa/4.0/
"""
from pathlib import Path
from urllib.request import Request, urlopen
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / 'tools' / 'reference'
OUT = ROOT / 'assets' / 'art'


def download(name, url):
    path = REF / name
    if not path.exists():
        with urlopen(Request(url, headers={'User-Agent': 'TrainMathPrototype/1.0'})) as response:
            data = response.read()
        path.write_bytes(data)
    return Image.open(path).convert('RGBA')


def main():
    image = download('class700_0.png', 'https://upload.wikimedia.org/wikipedia/commons/7/7b/Thameslink_Class_700-0.png')
    print('Class 700 source:', image.size)
    # Locate flexible gangways from alpha coverage between successive cars.
    alpha = image.getchannel('A')
    bbox = alpha.getbbox()
    left, top, right, bottom = bbox
    coverage = [sum(alpha.crop((x,top,x+1,bottom)).getdata()) for x in range(image.width)]
    cuts = [left]
    for i in range(1,8):
        expected = left+(right-left)*i/8
        lo, hi = int(expected-35), int(expected+35)
        cuts.append(min(range(lo,hi), key=lambda x: coverage[x]))
    cuts.append(right)
    print('Car cuts:', cuts, 'vertical bounds:', top, bottom)
    for filename, index in [('train_highspeed.png',7), ('rail_car_700.png',6)]:
        car = image.crop((cuts[index],top,cuts[index+1],bottom))
        car.save(OUT / filename)
        print(filename, car.size)

    image = download('class465.png', 'https://upload.wikimedia.org/wikipedia/commons/5/56/Southeastern_Class_465.png')
    alpha = image.getchannel('A')
    left, top, right, bottom = alpha.getbbox()
    coverage = [sum(alpha.crop((x,top,x+1,bottom)).getdata()) for x in range(image.width)]
    cuts = [left]
    for i in range(1,4):
        expected = left+(right-left)*i/4
        cuts.append(min(range(int(expected-35),int(expected+35)),key=lambda x:coverage[x]))
    cuts.append(right)
    print('Class 465 source:',image.size,'cuts:',cuts)
    for filename,index in [('train_networker.png',3),('rail_car_465.png',2)]:
        car=image.crop((cuts[index],top,cuts[index+1],bottom))
        car.save(OUT/filename)
        print(filename,car.size)


if __name__ == '__main__':
    main()
