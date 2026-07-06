from app.services.syntax_parser import parse_syntax_structure


def test_parse_function_structure():
    source = """
def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
""".strip()

    result = parse_syntax_structure(source)

    assert result.lens == "syntax-structure"
    assert result.errors == []
    assert result.root.kind == "Module"
    function = result.root.children[0]
    assert function.kind == "FunctionDef"
    assert function.label == "function gc_content"
    assert [child.kind for child in function.children] == [
        "arguments",
        "Assign",
        "Return",
    ]


def test_parse_syntax_error_returns_error_payload():
    result = parse_syntax_structure("def broken(:")

    assert result.lens == "syntax-structure"
    assert result.root.kind == "Module"
    assert len(result.errors) == 1
    assert result.errors[0].message.startswith("invalid syntax")
