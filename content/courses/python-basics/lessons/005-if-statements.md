# 条件判断

## 让程序做决定

条件判断让程序根据数据状态走不同路线。

```python
quality = 31
if quality >= 30:
    print("pass")
else:
    print("review")
```

这里的重点不是 `if` 这个词，而是条件表达式：`quality >= 30` 会得到 `True` 或 `False`。

## 条件测试要读起来像一句话

好的条件通常很容易读：

- `score >= 30`
- `file_type in allowed`
- `sequence not in rejected`

如果条件读起来绕，先把变量名改清楚，代码会立刻温和很多。

## 列表也可以参与判断

```python
allowed = ["fastq", "fasta"]
file_type = "fasta"

if file_type in allowed:
    print("supported")
```

`in` 让你检查一个值是否在某组候选里。以后判断文件类型、碱基是否合法、样本是否已经处理过，都会用到它。

## 在 lens 里观察

打开 execution flow lens，看 `if` 如何形成分支。静态 lens 不会判断某次运行实际走了哪条路，但它会告诉你：代码里存在怎样的可能路线。

## 小练习

你会按分数分类，并筛选足够长的序列。把判断写得直白，比把它写得聪明更重要。
