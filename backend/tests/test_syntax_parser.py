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
    assert function.id == "module.0"
    assert [child.kind for child in function.children] == [
        "arguments",
        "Assign",
        "Return",
    ]
    arguments, assignment, return_node = function.children
    assert arguments.id == "module.0.0"
    assert arguments.children[0].id == "module.0.0.0"
    assert arguments.children[0].detail is None
    assert assignment.id == "module.0.1"
    assert assignment.detail == "gc"
    assert assignment.span.model_dump() == {
        "start_line": 2,
        "start_col": 4,
        "end_line": 2,
        "end_col": 40,
    }
    assert return_node.id == "module.0.2"
    assert return_node.detail == "gc / len(seq)"
    assert return_node.span.model_dump() == {
        "start_line": 3,
        "start_col": 4,
        "end_line": 3,
        "end_col": 24,
    }


def test_parse_function_structure_includes_nested_calls_under_assignment_and_return():
    source = """
def compute(seq):
    value = prefix + normalize(seq.strip())
    return summarize(seq.lower()) + suffix
""".strip()

    result = parse_syntax_structure(source)

    function = result.root.children[0]
    assignment = function.children[1]
    return_node = function.children[2]

    assert [child.kind for child in assignment.children] == ["Call"]
    assignment_call = assignment.children[0]
    assert assignment_call.id == "module.0.1.1.2"
    assert assignment_call.detail == "normalize"
    assert assignment_call.span.model_dump() == {
        "start_line": 2,
        "start_col": 21,
        "end_line": 2,
        "end_col": 43,
    }
    assert [child.kind for child in assignment_call.children] == ["Call"]
    assert assignment_call.children[0].id == "module.0.1.1.2.1"
    assert assignment_call.children[0].detail == "seq.strip"
    assert [child.kind for child in return_node.children] == ["Call"]
    return_call = return_node.children[0]
    assert return_call.id == "module.0.2.0.0"
    assert return_call.detail == "summarize"
    assert return_call.span.model_dump() == {
        "start_line": 3,
        "start_col": 11,
        "end_line": 3,
        "end_col": 33,
    }
    assert [child.kind for child in return_call.children] == ["Call"]
    assert return_call.children[0].id == "module.0.2.0.0.1"
    assert return_call.children[0].detail == "seq.lower"


def test_parse_syntax_error_returns_error_payload():
    result = parse_syntax_structure("def broken(:")

    assert result.lens == "syntax-structure"
    assert result.root.kind == "Module"
    assert len(result.errors) == 1
    assert result.errors[0].message.startswith("invalid syntax")


def test_parse_if_structure_shows_condition_body_and_else():
    source = """
if score > threshold:
    report(score)
else:
    warn(score)
""".strip()

    result = parse_syntax_structure(source)

    if_node = result.root.children[0]
    assert if_node.kind == "If"
    assert if_node.detail == "score > threshold"
    assert [child.kind for child in if_node.children] == [
        "Condition",
        "Body",
        "Else",
    ]
    condition, body, else_branch = if_node.children
    assert condition.detail == "score > threshold"
    assert [child.detail for child in body.children] == ["report(score)"]
    assert [child.detail for child in else_branch.children] == ["warn(score)"]


def test_parse_loop_headers_show_iteration_and_condition():
    source = """
for record in records:
    normalize(record)

while queue:
    queue.pop()
""".strip()

    result = parse_syntax_structure(source)

    for_node = result.root.children[0]
    while_node = result.root.children[1]

    assert for_node.kind == "For"
    assert for_node.detail == "record in records"
    assert [child.kind for child in for_node.children] == ["Iterator", "Body"]
    iterator, body = for_node.children
    assert iterator.detail == "records"
    assert iterator.children == []
    assert body.children[0].detail == "normalize(record)"

    assert while_node.kind == "While"
    assert while_node.detail == "queue"
    assert [child.kind for child in while_node.children] == ["Condition", "Body"]
    assert while_node.children[1].children[0].detail == "queue.pop()"


def test_parse_control_flow_headers_keep_nested_calls():
    source = """
if check(score):
    report(score)

for record in normalize(records):
    use(record)

while ready():
    step()
""".strip()

    result = parse_syntax_structure(source)

    if_node, for_node, while_node = result.root.children

    if_condition = if_node.children[0]
    assert if_condition.kind == "Condition"
    assert [child.kind for child in if_condition.children] == ["Call"]
    assert if_condition.children[0].detail == "check"

    assert for_node.detail == "record in normalize(records)"
    assert [child.kind for child in for_node.children] == ["Iterator", "Body"]
    iterator, body = for_node.children
    assert iterator.children[0].kind == "Call"
    assert iterator.children[0].detail == "normalize"
    assert body.children[0].detail == "use(record)"

    while_condition = while_node.children[0]
    assert while_condition.kind == "Condition"
    assert [child.kind for child in while_condition.children] == ["Call"]
    assert while_condition.children[0].detail == "ready"


def test_parse_control_flow_keeps_empty_body_wrappers():
    source = """
if ready():
    pass

for record in records:
    pass

while active:
    pass
""".strip()

    result = parse_syntax_structure(source)

    if_node, for_node, while_node = result.root.children

    assert [child.kind for child in if_node.children] == ["Condition", "Body"]
    assert if_node.children[1].children == []

    assert [child.kind for child in for_node.children] == ["Iterator", "Body"]
    assert for_node.children[1].children == []

    assert [child.kind for child in while_node.children] == ["Condition", "Body"]
    assert while_node.children[1].children == []
