from pathlib import Path
import base64,re,json,io
from PIL import Image
root=Path(__file__).resolve().parents[1]
h=(root/'index.html').read_text(); css=(root/'style.css').read_text(); js=(root/'config.js').read_text()+'\n'+(root/'script.js').read_text()
assets={}; fallback={}
ui={str(f.relative_to(root)):'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets').rglob('*.webp')}
for path,data in ui.items(): css=css.replace("url('"+path+"')","url('"+data+"')")
for f in sorted((root/'assets/tiles').glob('*.webp')):
 assets[f.stem]='data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode()
 buf=io.BytesIO(); Image.open(f).save(buf,format='PNG',optimize=True)
 fallback[f.stem]='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
h=re.sub(r'<link rel="stylesheet"[^>]+>',lambda _: '<style>'+css+'</style>',h)
js='const MUSIC_DATA='+json.dumps('data:audio/mpeg;base64,'+base64.b64encode((root/'assets/audio/pomegranate_tiles.mp3').read_bytes()).decode())+';\n'+'const UI_DATA='+json.dumps(ui)+';\nconst TILE_DATA='+json.dumps(assets)+';\nconst TILE_FALLBACK='+json.dumps(fallback)+';\n'+js
h=re.sub(r'<script src="config.js[^>]+></script><script src="script.js[^>]+></script>',lambda _: '<script>'+js+'</script>',h)
(root.parent/'Reevaal-v0.7.6-preview.html').write_text(h)
