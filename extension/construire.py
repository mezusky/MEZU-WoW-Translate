"""Fabrique lexique.js (léger) à partir des dictionnaires du dépôt."""
import json,re
P=json.load(open(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else '../data/datapack.json'))
# mots qui servent aussi de verbes ou qui cassent la phrase : traités par les règles, pas par le dictionnaire
NON=set('''cast casts pool pooling dump capped capping overcap overcapping kick pull interrupt interrupts filler rage gear gearing globals main ramp ramps ramping defensive defensives cooldown cooldowns pandemic simming downrank fish\u0020for embellishment precast finisher finishers spec specs proc procs opener burst buff buffs debuff debuffs tank tanks threat aggro uptime cleave bleed bleeds snapshotting socket sockets'''.split())|{'bank charges','hold an ability','holding an ability','keep your buffs up','run out of mana','use on cooldown','comes off cooldown','always be casting','fish for','downranking','generate resources','build holy power','pool charges','pool your charges','pool charges of','bank charges of','avoid downtime','on the pull','before the pull','low hp','out of mana','pre-pull','no downtime','without downtime','during downtime'}
J={}
for en,fr in P['jargon'].items():
    k=en.lower()
    if k in NON or k==fr.lower() or len(en)<3:continue
    J.setdefault(k,fr[0].lower()+fr[1:] if en[0].isupper() and fr[1:2].islower() and ' ' in en else fr)
J.update({'tier set':'set de classe','holy power':'Puissance sacrée','hit rating':'score de toucher','spell power':'puissance des sorts','attack power':'puissance d’attaque','healing power':'puissance de soins','hit chance':'chance de toucher','crit chance':'chance de coup critique','trash packs':'packs de trash','spirit':'Esprit','stamina':'Endurance','intellect':'Intelligence','agility':'Agilité','leveling':'leveling','consumables':'consommables','flask':'flacon','flasks':'flacons','action bars':'barres d’action','keybinds':'raccourcis','auto attacks':'attaques automatiques','world buffs':'buffs mondiaux','world buff':'buff mondial','raid buffs':'buffs de raid','off-spec':'spé secondaire','main spec':'spé principale','two-handed weapon':'arme à deux mains','two-hander':'arme à deux mains','one-handed weapon':'arme à une main','shield':'bouclier','melee range':'portée de mêlée','quest rewards':'récompenses de quête','dungeon':'donjon','dungeons':'donjons','hero talent':'talent héroïque','hero talents':'talents héroïques','gear':'équipement','trinket':'bijou','trinkets':'bijoux','enchant':'enchantement','enchants':'enchantements','gems':'gemmes','spell rank':'rang du sort','rested experience':'expérience de repos','elite':'élite'})
for k in('short cooldown','short cooldowns','very short cooldowns','damage output','shield','enchant','gear','dungeon','dungeons','single target','leveling','elite'):J.pop(k,None)
J['races']='races';J['race']='race';J['drain tanking']='drain tank';J['drain tank']='drain tank';J['pet']='familier';J['pets']='familiers';J['downtime']='temps mort';J['single target']='monocible';J['single-target']='monocible'
E=P['entities'];noms={}
for k in('quest_area','reputation','profession','race'):
    for v in E[k].values():
        if v.get('en') and v.get('fr') and len(v['en'])>4 and v['en']!=v['fr'] and v['en'] not in('Human','Humans'):noms[v['en']]=v['fr'][4:] if v['fr'].startswith('Les ') and k!='reputation' else v['fr']
classes={v['en']:v['fr'] for v in E['class'].values()};specs={v['en']:v['fr'] for v in E['specialization'].values() if v['en'] not in('Witch','Slayer','Inquisitor','Ferocity','Tenacity','Cunning')}
L={'jargon':J,'noms':noms,'classes':classes,'specs':specs}
open('lexique.js','w').write('/* Fabriqué par construire.py : ne pas modifier à la main. */\nglobalThis.MZT_LEX='+json.dumps(L,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(J),len(noms))
