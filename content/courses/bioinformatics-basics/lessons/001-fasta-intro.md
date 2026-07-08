# FASTA 序列入门

这一课把 DNA 序列先当作普通字符串处理。你可以观察字符串计数、变量命名和简单算术表达式如何组合成一个可运行的小分析。

```python
sequence = "ATGCGTAA"

gc = sequence.count("G") + sequence.count("C")
gc_ratio = gc / len(sequence)
print(gc_ratio)
```
