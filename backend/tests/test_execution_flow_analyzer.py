from app.services.execution_flow_analyzer import analyze_execution_flow


def test_analyze_function_execution_flow_steps():
    source = """
def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    if gc > 0:
        return gc
    return 0
""".strip()

    result = analyze_execution_flow(source)

    assert result.lens == "execution-flow"
    assert result.errors == []
    assert [step.kind for step in result.steps] == [
        "function",
        "assignment",
        "branch",
        "return",
        "return",
    ]
    assert [step.order for step in result.steps] == [1, 2, 3, 4, 5]

    function_step = result.steps[0]
    assert function_step.label == "define function gc_content"
    assert function_step.depth == 0
    assert function_step.span is not None
    assert function_step.span.start_line == 1

    branch_step = result.steps[2]
    assert branch_step.label == "if gc > 0"
    assert branch_step.depth == 1
    assert branch_step.span is not None
    assert branch_step.span.start_line == 3

    nested_return = result.steps[3]
    assert nested_return.label == "return gc"
    assert nested_return.depth == 2
    assert nested_return.span is not None
    assert nested_return.span.start_line == 4


def test_analyze_execution_flow_loop_and_call_steps():
    source = """
for record in records:
    print(record)
""".strip()

    result = analyze_execution_flow(source)

    assert result.errors == []
    assert [(step.kind, step.label, step.depth) for step in result.steps] == [
        ("loop", "for record in records", 0),
        ("call", "call print", 1),
    ]


def test_analyze_execution_flow_with_try_and_loop_control_steps():
    source = """
with open(path) as handle:
    try:
        for line in handle:
            if not line:
                continue
            break
    except OSError as error:
        print(error)
    finally:
        print("done")
""".strip()

    result = analyze_execution_flow(source)

    assert result.errors == []
    assert [(step.kind, step.label, step.depth) for step in result.steps] == [
        ("context", "with open(path) as handle", 0),
        ("exception", "try", 1),
        ("loop", "for line in handle", 2),
        ("branch", "if not line", 3),
        ("loop_control", "continue", 4),
        ("loop_control", "break", 3),
        ("exception", "except OSError as error", 1),
        ("call", "call print", 2),
        ("exception", "finally", 1),
        ("call", "call print", 2),
    ]

    continue_step = result.steps[4]
    assert continue_step.span is not None
    assert continue_step.span.start_line == 5
    assert result.steps[6].detail == "OSError as error"


def test_analyze_execution_flow_match_case_and_raise_steps():
    source = """
match status:
    case "ok":
        return status
    case _:
        raise ValueError(status)
""".strip()

    result = analyze_execution_flow(source)

    assert result.errors == []
    assert [(step.kind, step.label, step.depth) for step in result.steps] == [
        ("match", "match status", 0),
        ("case", "case 'ok'", 1),
        ("return", "return status", 2),
        ("case", "case _", 1),
        ("raise", "raise ValueError(status)", 2),
    ]

    match_step = result.steps[0]
    assert match_step.detail == "status"
    assert match_step.span is not None
    assert match_step.span.start_line == 1

    raise_step = result.steps[4]
    assert raise_step.detail == "ValueError(status)"
    assert raise_step.span is not None
    assert raise_step.span.start_line == 5


def test_analyze_execution_flow_syntax_error_returns_error_payload():
    result = analyze_execution_flow("def broken(:")

    assert result.lens == "execution-flow"
    assert result.steps == []
    assert len(result.errors) == 1
    assert result.errors[0].message.startswith("invalid syntax")
