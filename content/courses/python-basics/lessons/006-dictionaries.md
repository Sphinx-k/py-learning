# 字典与嵌套数据

## 用键和值描述对象

列表适合存放一组同类值。字典更适合描述一个对象。

```python
sample = {"id": "S1", "organism": "yeast", "reads": 1200}
print(sample["id"])
sample["status"] = "ready"
```

`id`、`organism`、`reads` 是键，对应的内容是值。读代码时，可以把字典看成一张小记录卡。

## 遍历字典

字典可以遍历键、值，也可以同时遍历键值对。

```python
for key, value in sample.items():
    print(key, value)
```

这让你能把结构化数据转成文本报告、表格行或检查结果。

## 累计计数

字典也常被用来计数。

```python
sequence = "AAGTCC"
counts = {}

for base in sequence:
    counts[base] = counts.get(base, 0) + 1
```

`get(base, 0)` 的意思是：如果已有这个键，就取原来的值；如果没有，就从 0 开始。

## 在 lens 里观察

重点看：

- `Dict`：字典字面量。
- `Subscript`：通过键读取或写入。
- `For`：遍历结构。
- `Call`：调用 `items()` 或 `get()`。

## 小练习

你会描述一个样本，并统计序列中的 A/C/G/T。它们是后续生信方向很自然的基础动作。
