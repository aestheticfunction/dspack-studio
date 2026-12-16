#!/usr/bin/env python3
"""A6.2 independent review: the reviewer's adversarial JSON texts for `sha256:json-stringify/1`.
Each case is a JSON TEXT (what a file would hold). Written to hash-cases.json as [{id, json}]."""
import json

C = []
def case(i, text):
    C.append({"id": i, "json": text})

# whitespace and line endings
case("ws-compact", r'{"k":[1,2,{"z":null}],"m":"x"}')
case("ws-spread", "{\r\n\t\"k\" : [ 1 ,\n 2 , { \"z\" : null } ] ,\r\n \"m\" :\t\"x\"\r\n}\r\n")
# number respellings: all must serialize alike
case("num-plain", r'[20,0.5,1000000,0.000001,-7]')
case("num-respelled", r'[2.0e1,5E-1,1e6,1.0E-6,-7.000]')
case("num-edges", r'[1e21,1E+21,999999999999999900000,1e20,123e-20,1e-6,1e-7,0.00000123,4.35,0.1,0.2,0.30000000000000004,100e-2,0.5e1]')
case("num-big-int", r'[9007199254740991,9007199254740992,9007199254740993,9007199254740995,18446744073709551615,1e300]')
case("num-limits", r'[1.7976931348623157e308,5e-324,2.2250738585072014e-308,2.2250738585072011e-308,4.9e-324,2.4703282292062328e-324,1e-400]')
case("num-negative-zero", r'[-0,-0.0,0,-0e0,0.0]')
case("num-zero-plain", r'[0,0,0,0,0]')
case("num-overflow-pos", r'{"a":1e400}')
case("num-overflow-neg", r'{"a":[-1e400]}')
case("num-overflow-boundary", r'[1.7976931348623159e308]')
case("num-overflow-deep", r'{"a":{"b":[{"c":2e308}]}}')
case("num-just-finite", r'[1.7976931348623158e308]')
# strings and escapes
case("str-controls", r'"\u0000\u0001\u0007\b\t\n\u000b\f\r\u000e\u001f \u007f\u0080"')
case("str-solidus", r'["/","\/","\\","\"","\u2028\u2029","\u00e9","e\u0301"]')
case("str-respelled-a", r'{"name":"Review"}')
case("str-respelled-b", r'{"name":"\u0052evi\u0065w"}')
case("str-lone-high", r'"\ud83d"')
case("str-lone-low", r'"\ude00 tail"')
case("str-reversed-pair", r'"\ude00\ud83d"')
case("str-pair-escaped", r'"\ud83d\ude00"')
case("str-pair-raw", '"\U0001F600"')
case("str-high-then-text", r'"\ud83dx\ud83d\ud83d\ude00"')
case("str-bom-inside", '"\ufeffx"')
case("str-nfc", '"\u00e9"')
case("str-nfd", '"e\u0301"')
# member order
case("keys-order-a", r'{"alpha":1,"beta":{"x":1,"y":2},"gamma":[1,2]}')
case("keys-order-b", r'{"gamma":[1,2],"beta":{"y":2,"x":1},"alpha":1}')
case("keys-index", r'{"b":1,"10":2,"2":3,"a":4,"01":5,"-1":6,"1.5":7,"4294967294":8,"4294967295":9,"4294967296":10,"0":11," 1":12,"1e3":13,"00":14,"9":15}')
case("keys-index-nested", r'{"data":{"zeta":{"3":"c","1":"a","2":"b","x":0},"7":true}}')
case("keys-fullwidth-digit", '{"b":1,"\uff11":2,"1":3}')
case("keys-empty", r'{"":1,"a":{"":{"":[]}}}')
case("keys-escaped-same", r'{"a":1,"b":2,"\u0061":3}')
case("keys-builtin-names", r'{"constructor":1,"toString":2,"hasOwnProperty":3,"valueOf":{"prototype":4}}')
# duplicate members
case("dup-simple", r'{"a":1,"b":2,"a":3}')
case("dup-index", r'{"1":"a","b":1,"1":"c","0":2,"b":9}')
case("dup-object-then-scalar", r'{"a":{"x":1},"b":2,"a":"last"}')
case("dup-nested", r'{"o":{"k":1,"k":2,"j":3,"k":4}}')
# __proto__
case("proto-top", r'{"__proto__":{"x":1},"y":2}')
case("proto-dup", r'{"__proto__":1,"z":0,"__proto__":2}')
case("proto-nested", r'{"data":{"a":1,"__proto__":{"polluted":true},"b":2}}')
case("proto-null", r'{"__proto__":null}')
case("proto-array", r'{"__proto__":[1,2]}')
# structure
case("empty-forms", r'[{},[],"",null,{"a":{}},[[]]]')
case("deep", "[" * 60 + r'{"k":"v"}' + "]" * 60)
case("scalars", r'[true,false,null]')
case("top-string", r'"just a string"')
case("top-number", r'42')
case("top-null", r'null')

json.dump(C, open("hash-cases.json", "w", encoding="utf-8"), indent=1, ensure_ascii=True)
print(len(C), "cases")
