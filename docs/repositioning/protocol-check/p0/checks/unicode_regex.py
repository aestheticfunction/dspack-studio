"""Unicode-capable patterns for jsonschema.

The 1.0 `common_types.json` `Extensions` keys are UAX #31 identifiers, written `^[\\p{XID_Start}_][\\p{XID_Continue}]*$`.
Python's `re` cannot parse `\\p{...}`, so jsonschema (which evaluates `pattern`, `patternProperties` and the pattern
part of `additionalProperties` and `unevaluatedProperties` with `re`) raises on any catalog that has extensions.

`use_unicode_regex()` makes jsonschema evaluate those keywords with the `regex` module, which implements Unicode
properties; nothing else changes: no schema is edited and no keyword is weakened. jsonschema and regex are pinned in
setup.sh, and the substitution is checked to be in effect (and to enforce the pattern) by controls in the checks that
use it, so a jsonschema upgrade that moved its pattern evaluation would show up as an untrustworthy check.
"""
import regex
import jsonschema._keywords as _keywords
import jsonschema._utils as _utils


def use_unicode_regex():
    _keywords.re = regex
    _utils.re = regex
    return regex
