from app.services.scope_analyzer import analyze_scope_structure


def test_analyze_function_scope_symbols():
    source = """
def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
""".strip()

    result = analyze_scope_structure(source)

    assert result.lens == "scope"
    assert result.errors == []
    assert [scope.kind for scope in result.scopes] == ["module", "function"]

    function_scope = result.scopes[1]
    assert function_scope.id == "function.gc_content"
    assert function_scope.name == "gc_content"
    assert function_scope.span is not None
    assert function_scope.span.start_line == 1

    symbols = {(symbol.name, symbol.role): symbol for symbol in function_scope.symbols}
    assert ("seq", "parameter") in symbols
    assert symbols[("seq", "parameter")].span is not None
    assert symbols[("seq", "parameter")].span.start_line == 1
    assert ("gc", "assignment") in symbols
    assert symbols[("gc", "assignment")].span is not None
    assert symbols[("gc", "assignment")].span.start_line == 2
    assert ("len", "reference") in symbols


def test_analyze_module_imports_assignments_and_loop_variables():
    source = """
import pathlib as pl
from math import sqrt

records = ["A", "B"]
for record in records:
    print(record)
""".strip()

    result = analyze_scope_structure(source)

    module_scope = result.scopes[0]
    assert module_scope.id == "module"
    assert module_scope.kind == "module"
    symbols = [(symbol.name, symbol.role, symbol.detail) for symbol in module_scope.symbols]
    assert ("pl", "import", "pathlib") in symbols
    assert ("sqrt", "import", "math.sqrt") in symbols
    assert ("records", "assignment", None) in symbols
    assert ("record", "loop_variable", None) in symbols
    assert ("print", "reference", None) in symbols


def test_analyze_scope_syntax_error_returns_error_payload():
    result = analyze_scope_structure("def broken(:")

    assert result.lens == "scope"
    assert result.scopes[0].kind == "module"
    assert result.scopes[0].symbols == []
    assert len(result.errors) == 1
    assert result.errors[0].message.startswith("invalid syntax")
