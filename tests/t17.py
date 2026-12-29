from playwright.sync_api import sync_playwright
import shutil,json
E='/tmp/ext17t';shutil.rmtree(E,ignore_errors=True);shutil.copytree('/home/claude/ext16',E)
m=json.load(open(E+'/manifest.json'));m['host_permissions']+=m.pop('optional_host_permissions');json.dump(m,open(E+'/manifest.json','w'))
p=E+'/traduction/moteur.js';s=open(p).read();open(p,'w').write("globalThis.Translator={availability:async()=>'available',create:async()=>({translate:async s=>{const D={is:'est',the:'le',easiest:'plus simple',of:'de',specs:'spés',with:'avec',new:'nouveau',and:'et',powerful:'puissant',for:'pour',player:'joueur',More:'Plus',text:'texte',reader:'lecteur'};return s.replace(/\\b[A-Za-z]+\\b/g,w=>D[w]||w)}})};\n"+s)
bg=open(E+'/background.js').read().replace('chrome.runtime.getManifest().optional_host_permissions',json.dumps(["https://mobalytics.gg/*"]));open(E+'/background.js','w').write(bg)
PAGE='''<!doctype html><html lang="en"><body><main><h1>Warlock Guide</h1><div class="lexical" data-lexical-editor="true" contenteditable="false"><p><span style="display:inline-block"><span>Affliction</span></span><span data-lexical-text="true"> is the easiest of the specs with the new and powerful </span><span style="display:inline-flex"><span>Wrack</span></span><span data-lexical-text="true"> for the player and the raid.</span></p></div>'''+'<p>More text for the reader of the guide.</p>'*12+'''</main><script>const e=document.querySelector('[data-lexical-editor]'),h=e.innerHTML;let o;e.__lexicalEditor={_observer:o=new MutationObserver(()=>{o.disconnect();e.innerHTML=h;o.observe(e,{childList:true,subtree:true,characterData:true})})};o.observe(e,{childList:true,subtree:true,characterData:true})</script></body></html>'''
with sync_playwright() as pw:
    shutil.rmtree('/tmp/p17',ignore_errors=True)
    c=pw.chromium.launch_persistent_context('/tmp/p17',headless=True,channel='chromium',args=[f'--disable-extensions-except={E}',f'--load-extension={E}'])
    c.route('https://mobalytics.gg/**',lambda r:r.fulfill(status=200,content_type='text/html',body=PAGE));c.route('https://nether.wowhead.com/**',lambda r:r.abort())
    sw=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker')
    sw.evaluate("()=>chrome.storage.sync.set({trad:true})");g=c.new_page();g.wait_for_timeout(1500);er=[];g.on('pageerror',lambda e:er.append(str(e)))
    print(sw.evaluate("async()=>(await chrome.scripting.getRegisteredContentScripts()).map(x=>x.id+' '+(x.world||'')+' '+x.matches.length)"))
    g.goto('https://mobalytics.gg/wow-forever/x');g.wait_for_timeout(3000);print(g.inner_text('.lexical'),'|',g.inner_text('h1'),'|',g.inner_text('.mzt-barre'),er)
    g.goto('https://mobalytics.gg/lol/x');g.wait_for_timeout(1200);print('hors WoW :',g.inner_text('h1'),g.locator('.mzt-barre').count())
