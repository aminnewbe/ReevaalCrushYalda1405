from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((root.parent/'Reevaal-v0.5.0-preview-fixed.html').read_text());page.wait_for_function("!document.getElementById('b-start').disabled");page.click('#b-start');page.wait_for_selector('#board .t');
 print(page.evaluate('''()=>{for(let i=0;i<1000;i++){initBoard();if(countMoves(3)<3||matchesAt().length)throw Error('initial');for(let r=0;r<N;r++)for(let c=0;c<N;c++)S.b[r][c]={type:rnd(),sp:null};stabilize();if(!hasMoves()||matchesAt().length)throw Error('stable')}render();return '1000 initial + 1000 stabilization checks passed'}'''))
 page.evaluate('endGame()');page.click('#b-otp');page.fill('#ph-in','091234567891234');assert page.input_value('#ph-in')=='09123456789';page.check('#pv');assert page.is_enabled('#b-send');page.click('#b-send');page.evaluate("S.won=[{type:'empty'}];summary()");assert not page.is_visible('#b-copy');assert not page.is_visible('#sum-track');assert not errors,errors;print('phone and no-prize summary passed');b.close()
