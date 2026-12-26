# controls.py <name> <checkout>: undo one part of the correction
import sys
n,w=sys.argv[1:3]; X=w+'/apps/composer/experimental/confirm/'
C={
 'beside-not-kept':('put.ts','chooseNear(shapes, pressed, room, natural, over)','choose("elsewhere", shapes, pressed, room, natural, over)'),
 'half-the-row':('confirm-css.ts','grid-template-columns: minmax(0, 1fr) 36px fit-content(calc(100% - 132px)); gap','grid-template-columns: minmax(0, 1fr) 36px fit-content(calc(50% - 18px)); gap'),
 'not-looked-at-again':('put.ts','if (shorter.size && lost > 0.5) {','if (shorter.size && lost > 1e9) {'),
}
f,a,b=C[n]; s=open(X+f).read(); assert s.count(a)==1,(n,s.count(a)); open(X+f,'w').write(s.replace(a,b))
