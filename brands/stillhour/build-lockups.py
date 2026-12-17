"""Builds the final Stillhour logo files (symbol, small symbol, horizontal and stacked
lockups, light and reversed) with the wordmark as outlines.

Usage: python3 brands/stillhour/build-lockups.py FONT_DIR
FONT_DIR holds fraunces.woff2 (opsz 144, wght 400, SOFT 100) and inter.woff2 (wght 500),
both OFL-1.1 from Google Fonts. Then run: npx svgo -q brands/stillhour/assets/logo/final/*.svg
"""
import json, subprocess, sys
import os
root=os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONTS=sys.argv[1] if len(sys.argv)>1 else 'fonts'
out=f'{root}/brands/stillhour/assets/logo/final'
E,D,L='#372418','#edaa72','#f9f4ef'
def ol(font,text,size,tr=0):
    return json.loads(subprocess.check_output(['python3','-I',f'{root}/scripts/outline_text.py',font,text,str(size),str(tr)]))
W=ol(f'{FONTS}/fraunces.woff2','Stillhour',100,-0.005)
C=ol(f'{FONTS}/inter.woff2','COFFEE',19,0.28)
def symbol(ink):  # classic hourglass, original 120 box; content bounds x28..92 y16..104.5
    return f'''<path d="M30 18h60L62 56h-4z" fill="{ink}" stroke="{ink}" stroke-width="4" stroke-linejoin="round"/>
<circle cx="60" cy="61" r="3" fill="{ink}"/><path d="M44.2 84h31.6L90 102H30z" fill="{D}"/>
<path d="M60 66l30 36H30z" fill="none" stroke="{ink}" stroke-width="5" stroke-linejoin="round"/>'''
def small(ink):
    return f'''<path d="M24 16h72L64 56h-8z" fill="{ink}" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>
<path d="M60 63l36 41H24z" fill="{D}" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>'''
def svg(vb,body,title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><title>{title}</title>\n{body}\n</svg>\n'
for rev,ink,suf in [(False,E,''),(True,L,'-reversed')]:
    t=' (reversed, for dark backgrounds)' if rev else ''
    open(f'{out}/symbol{suf}.svg','w').write(svg('24 12 72 96',symbol(ink),'Stillhour Coffee symbol'+t))
    open(f'{out}/symbol-small{suf}.svg','w').write(svg('16 8 88 104',small(ink),'Stillhour Coffee symbol, small sizes'+t))
    # horizontal: symbol box 72x96 scaled 1.2 -> 86.4x115.2 at x=0,y=0 ; text starts x=112
    sx=1.2; tx=112; base=82; cbase=base+34
    body=f'<g transform="translate(0 0) scale({sx}) translate(-24 -12)">{symbol(ink)}</g>\n'
    body+=f'<path transform="translate({tx} {base})" fill="{ink}" d="{W["d"]}"/>\n'
    body+=f'<path transform="translate({tx+3} {cbase})" fill="{ink}" d="{C["d"]}"/>'
    wdt=tx+W['width']+4
    open(f'{out}/lockup-horizontal{suf}.svg','w').write(svg(f'0 0 {wdt:.0f} 116',body,'Stillhour Coffee horizontal lockup'+t))
    # stacked: symbol centred above
    sw=W['width']; cx=sw/2
    s2=1.1; symw=72*s2
    body=f'<g transform="translate({cx-symw/2:.2f} 0) scale({s2}) translate(-24 -12)">{symbol(ink)}</g>\n'
    b2=200
    body+=f'<path transform="translate(0 {b2})" fill="{ink}" d="{W["d"]}"/>\n'
    body+=f'<path transform="translate({cx-C["width"]/2:.2f} {b2+34})" fill="{ink}" d="{C["d"]}"/>'
    open(f'{out}/lockup-stacked{suf}.svg','w').write(svg(f'-4 0 {sw+8:.0f} {b2+36}',body,'Stillhour Coffee stacked lockup'+t))
print('ok')
