# Makes the app icon and splash screen from assets/icon-512.png, replacing Capacitor's defaults.
import glob, os, sys
from PIL import Image, ImageDraw
res = sys.argv[1]  # android/app/src/main/res
icon = Image.open('assets/icon-512.png').convert('RGBA')
legacy = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for d, s in legacy.items():
    folder = os.path.join(res, 'mipmap-' + d)
    sq = icon.resize((s, s), Image.LANCZOS)
    sq.save(os.path.join(folder, 'ic_launcher.png'))
    mask = Image.new('L', (s, s), 0); ImageDraw.Draw(mask).ellipse((0, 0, s - 1, s - 1), fill=255)
    rnd = Image.new('RGBA', (s, s), (0, 0, 0, 0)); rnd.paste(sq, (0, 0), mask)
    rnd.save(os.path.join(folder, 'ic_launcher_round.png'))
    # Adaptive icon foreground: 108dp canvas, launchers show roughly the middle 72dp, so the art fills ~75%.
    fs = s * 108 // 48; art = icon.resize((fs * 3 // 4,) * 2, Image.LANCZOS)
    fg = Image.new('RGBA', (fs, fs), (0, 0, 0, 0)); fg.paste(art, ((fs - art.width) // 2,) * 2)
    fg.save(os.path.join(folder, 'ic_launcher_foreground.png'))
# Splash: the icon centred on black, at each splash image's original size.
for path in glob.glob(os.path.join(res, 'drawable*', 'splash.png')):
    w, h = Image.open(path).size
    s = min(w, h) // 2
    out = Image.new('RGB', (w, h), (0, 0, 0))
    out.paste(icon.resize((s, s), Image.LANCZOS), ((w - s) // 2, (h - s) // 2))
    out.save(path)
print('icons and splash done')
