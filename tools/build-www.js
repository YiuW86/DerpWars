// Copies the game files the app needs into www/ (the folder Capacitor packs into the APK).
// Leaves out the original sprite sheets in assets/src and the dev tools, which the game never loads.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
const items = ['index.html', 'pad.html', 'pad.webmanifest', 'js', 'assets/sprites', 'assets/bg', 'assets/audio', 'assets/video', 'assets/icon-512.png'];
for (const it of items) fs.cpSync(path.join(root, it), path.join(out, it), { recursive: true });
console.log('www/ ready');
