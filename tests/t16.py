from playwright.sync_api import sync_playwright
import shutil,json,re
E='/tmp/ext16t';shutil.rmtree(E,ignore_errors=True);shutil.copytree('/home/claude/ext16',E)
m=json.load(open(E+'/manifest.json'));m['host_permissions']=m['host_permissions']+m.pop('optional_host_permissions');json.dump(m,open(E+'/manifest.json','w'))
# faux traducteur : garde les balises et marque le texte
FAUX="globalThis.Translator={availability:async()=>'available',create:async()=>({translate:async s=>s.replace(/\\bthe\\b/gi,'le')})};\n"
p=E+'/traduction/moteur.js';open(p,'r+').close();s=open(p).read();open(p,'w').write(FAUX+s)
PAGE='''<!doctype html><html lang="en-US"><head><title>Retribution Paladin Rotation - WoW: Forever</title></head><body style="background:#111;color:#ddd;font:16px sans-serif"><div id="main-contents"><h1>Retribution Paladin Rotation</h1><div id="guide-body">Use <a href="/forever/spell=20271/judgement"><img width=1 height=1>Judgement</a> and <b>keep your BiS trinkets</b> up for the boss.<br><br>Second line with <a href="/forever/spell=26573/x">Consecration</a> on cooldown and the threat it makes. More text the end of it, long enough to count as a real paragraph for the reader, the raid, the tank and the healer in the dungeon today. More text the end of it, long enough to count as a real paragraph for the reader.<ul><li>Best in Slot</li><li>Talents</li></ul></div></div></body></html>'''
with sync_playwright() as pw:
    shutil.rmtree('/tmp/p16',ignore_errors=True)
    c=pw.chromium.launch_persistent_context('/tmp/p16',headless=True,channel='chromium',args=[f'--disable-extensions-except={E}',f'--load-extension={E}'],viewport={'width':900,'height':600})
    sw=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker');ID=sw.url.split('/')[2]
    for v in('141','16'):print(v,sw.evaluate('m=>new Promise(r=>chrome.management.getPermissionWarningsByManifest(m,r))',open(f'/home/claude/ext{v}/manifest.json').read()))
    def rt(r):
        u=r.request.url
        if 'nether' in u:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({'name':'Jugement' if '20271' in u else 'Consécration'}))
        elif 'www.wowhead' in u:r.fulfill(status=200,content_type='text/html',body=PAGE)
        elif u.startswith('chrome-extension'):r.continue_()
        else:r.abort()
    c.route('**/*',rt)
    p=c.new_page();er=[];p.on('pageerror',lambda e:er.append(str(e)));p.on('console',lambda m:m.type=='error' and er.append(m.text))
    p.goto('https://www.wowhead.com/forever/guide/x');p.wait_for_timeout(1200);print('éteint :',p.locator('.mzt-barre').count())
    sw.evaluate("()=>chrome.storage.sync.set({trad:true})");p.wait_for_timeout(700)
    print(sw.evaluate("async()=>(await chrome.scripting.getRegisteredContentScripts()).map(x=>x.id)"))
    p.reload();p.wait_for_timeout(2500);print(p.inner_text('#main-contents'));print(p.inner_text('.mzt-barre'),p.inner_html('#guide-body')[:500],er[:3])
    p.hover('.mzt-mot >> nth=0');p.wait_for_timeout(200);p.screenshot(path='/tmp/t16a.png')
    p.click('.mzt-barre button');p.wait_for_timeout(1500);print(p.inner_text('.mzt-barre'),'|',p.inner_text('h1'))
    o=c.new_page();o.set_viewport_size({'width':340,'height':420});o.goto(f'chrome-extension://{ID}/popup.html');o.wait_for_timeout(1200);o.screenshot(path='/tmp/t16b.png');o.click('[data-vue=trad]');o.wait_for_timeout(500);print(o.inner_text('#page'));
    o.evaluate("self.Translator={}");o.click('#back');o.click('[data-vue=trad]');o.wait_for_timeout(400);o.screenshot(path='/tmp/t16c.png')
