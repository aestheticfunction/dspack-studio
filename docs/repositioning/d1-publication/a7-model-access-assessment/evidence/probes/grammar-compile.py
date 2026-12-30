"""Static probe: can xgrammar (SGLang's default grammar backend, and the engine Ollama uses for MLX models)
turn Composer's generation schemas into a grammar, and compile it against a large vocabulary?
No model is loaded and nothing is sent anywhere. The vocabulary is js-tiktoken's o200k_base (about 200,000
tokens), which stands in for a Qwen tokenizer of similar size; it is not Qwen's own vocabulary.
Usage: python grammar-compile.py <dir with *.schema.json and vocab-o200k.hex> [strict_mode: true|false]
"""
import json, sys, time, resource
import xgrammar as xgr

data = sys.argv[1]
strict = (sys.argv[2].lower() != "false") if len(sys.argv) > 2 else True
print("xgrammar", getattr(xgr, "__version__", "0.2.9 (pinned by install)"), "| strict_mode", strict)

vocab = [bytes.fromhex(line) for line in open(f"{data}/vocab-o200k.hex").read().split("\n") if line]
t = time.time()
tok = xgr.TokenizerInfo(vocab, vocab_type=xgr.VocabType.RAW, stop_token_ids=[len(vocab) - 1])
print(f"tokenizer info: {len(vocab)} tokens, built in {time.time() - t:.1f}s")

for name in ("astryx", "shadcn"):
    text = open(f"{data}/{name}.schema.json").read()
    print(f"== {name}: schema {len(text.encode())} bytes")
    try:
        t = time.time()
        g = xgr.Grammar.from_json_schema(text, strict_mode=strict)
        ebnf = str(g)
        print(f"   schema -> grammar: ok in {time.time() - t:.2f}s; grammar text {len(ebnf.encode())} bytes, {ebnf.count(chr(10)) + 1} rules")
    except Exception as e:
        print("   schema -> grammar: FAILED:", type(e).__name__, str(e)[:400])
        continue
    try:
        t = time.time()
        compiler = xgr.GrammarCompiler(tok, max_threads=8, cache_enabled=False)
        compiled = compiler.compile_json_schema(text, strict_mode=strict)
        dt = time.time() - t
        size = getattr(compiled, "memory_size_bytes", None)
        print(f"   compile against the vocabulary: ok in {dt:.1f}s; compiled size {size} bytes")
    except Exception as e:
        print("   compile against the vocabulary: FAILED:", type(e).__name__, str(e)[:400])
    print(f"   peak memory so far: {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024:.0f} MiB")
