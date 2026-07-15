# 文件与异常

## 程序开始接触外部世界

文件让程序保存和读取数据。异常让程序在遇到问题时，不至于立刻变成一团难读的失败。

为了让练习在工作台里稳定运行，这一课先用多行字符串模拟文件内容。

## 从文本行到结构化记录

```python
text = "S1,yeast\nS2,mouse"

for line in text.splitlines():
    sample_id, organism = line.split(",")
    print(sample_id, organism)
```

这就是很多数据解析的雏形：按行拆开，再按分隔符拆开，最后放进更清晰的数据结构。

## 异常不是失败的终点

```python
def safe_int(value):
    try:
        return int(value)
    except ValueError:
        return None
```

`try/except` 的意思不是掩盖错误，而是明确说明：这里可能失败，如果失败，我要用什么方式处理。

## 在 lens 里观察

execution flow lens 会显示 `try`、`except` 和返回路径。注意比较两种输入：`"42"` 和 `"NA"`，它们走向不同的结果。

## 小练习

你会解析样本行，并写一个安全整数转换函数。它们都是处理真实数据前很重要的小习惯。
