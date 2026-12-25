from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page(viewport={'width':512,'height':512});g.goto('file:///home/claude/barakat/tools/icon.html');g.screenshot(path='dist/icon-512.png')
    g.evaluate("document.getElementById('g').setAttribute('transform','translate(256 256) scale(.8) translate(-256 -256)')");g.screenshot(path='dist/icon-mask.png');b.close()
im=Image.open('dist/icon-512.png').convert('RGB');im.save('dist/icon-512.png')
for n in(180,192): im.resize((n,n),Image.LANCZOS).save(f'dist/icon-{n}.png')
Image.open('dist/icon-mask.png').convert('RGB').save('dist/icon-mask.png')
