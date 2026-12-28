"""Review's own real pointer, through the X server's XTEST extension (no browser automation involved in the press).
   xt.py move X Y | click X Y | wheel X Y N (N>0 down, N<0 up)"""
import ctypes, sys, time
X, T = ctypes.CDLL("libX11.so.6"), ctypes.CDLL("libXtst.so.6")
X.XOpenDisplay.restype = ctypes.c_void_p
d = ctypes.c_void_p(X.XOpenDisplay(None)); assert d
op, x, y = sys.argv[1], int(float(sys.argv[2])), int(float(sys.argv[3]))
T.XTestFakeMotionEvent(d, -1, x, y, 0); X.XFlush(d); time.sleep(.15)
if op == "click":
    for down in (1, 0): T.XTestFakeButtonEvent(d, 1, down, 0); X.XFlush(d); time.sleep(.07)
elif op == "wheel":
    n = int(sys.argv[4]); b = 5 if n > 0 else 4
    for _ in range(abs(n)):
        for down in (1, 0): T.XTestFakeButtonEvent(d, b, down, 0); X.XFlush(d); time.sleep(.03)
X.XSync(d, 0)
