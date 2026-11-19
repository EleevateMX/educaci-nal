# Verifica pares de contraste WCAG de la paleta Nuvemeter.
def L(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=sorted([L(a),L(b)],reverse=True); return (la+0.05)/(lb+0.05)
pairs=[
 ("light","fg/bg","#16132d","#fbfaff",4.5),("light","muted/bg","#5f5a7a","#fbfaff",4.5),("light","muted/card","#5f5a7a","#ffffff",4.5),
 ("light","primary/bg","#6a3df0","#fbfaff",4.5),("light","white/primary","#ffffff","#6a3df0",4.5),
 ("light","on-bright/teal","#16132d","#12b5a5",4.5),("light","on-bright/coral","#16132d","#ff5a73",4.5),("light","on-bright/sky","#16132d","#3e9bff",4.5),
 ("light","on-bright/sun","#16132d","#ffb21e",4.5),("light","on-bright/lime","#16132d","#7acb3a",4.5),
 ("light","white/destructive","#ffffff","#d42b45",4.5),("light","success/card","#0f7f57","#ffffff",4.5),
 ("light","secondary-fg/secondary","#3d2797","#ece7ff",4.5),("light","accent-fg/accent","#0b6f66","#e2f7f4",4.5),
]+[("light",f"chart-{i+1}/bg",c,"#fbfaff",3.0) for i,c in enumerate(["#6a3df0","#0e8f82","#e8405c","#b07800","#2b7fe0","#4f9a1e","#a23fc9","#d9661a"])]+\
 [("light",f"white/chart-{i+1}","#ffffff",c,3.0) for i,c in enumerate(["#6a3df0","#0e8f82","#e8405c","#b07800","#2b7fe0","#4f9a1e","#a23fc9","#d9661a"])]+[
 ("dark","fg/bg","#f2f0fb","#0f0d22",4.5),("dark","muted/card","#aaa4cc","#18153a",4.5),("dark","primary/bg","#9b7dff","#0f0d22",4.5),
 ("dark","primary/card","#9b7dff","#18153a",4.5),("dark","ink/primary","#16132d","#9b7dff",4.5),("dark","ink/destructive","#16132d","#ff6b81",4.5),
 ("dark","destructive/card","#ff6b81","#18153a",4.5),("dark","success/card","#3fd39b","#18153a",4.5),
 ("dark","secondary-fg/secondary","#d9ceff","#2a2160",4.5),("dark","accent-fg/accent","#8ff0e4","#10403c",4.5),
]+[("dark",f"chart-{i+1}/bg",c,"#0f0d22",3.0) for i,c in enumerate(["#8a66ff","#2fd3c2","#ff7088","#ffc24d","#66b0ff","#93dc57","#cc6eef","#ff9f5e"])]+\
 [("dark",f"ink/chart-{i+1}","#16132d",c,3.0) for i,c in enumerate(["#8a66ff","#2fd3c2","#ff7088","#ffc24d","#66b0ff","#93dc57","#cc6eef","#ff9f5e"])]
bad=0
for th,name,a,b,need in pairs:
    r=cr(a,b); ok=r>=need; bad+= not ok
    print(f"{'OK ' if ok else 'BAJO'} {th:5} {name:24} {r:5.2f} (mín {need})")
print("fallos:",bad)
