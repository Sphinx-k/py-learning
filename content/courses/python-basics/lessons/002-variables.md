# 变量、字符串和数字

## 变量是名字

变量不是一个神秘盒子。更好的想法是：变量是贴在某个值上的名字。

当你写下 `sample_name = "leaf"`，你是在告诉 Python：接下来可以用 `sample_name` 这个名字指向 `"leaf"` 这个字符串。

## 字符串需要被整理

真实数据很少天然干净。名字里可能有空格，大小写可能不统一，编号可能需要补零。

```python
raw_name = "  grace hopper\n"
clean_name = raw_name.strip().title()
print(clean_name)
```

这里的重点不是背方法名，而是理解链式处理：

- `strip()` 去掉两端空白。
- `title()` 调整单词首字母。
- 返回的新字符串可以继续被保存或打印。

## 数字也有表达方式

数字除了参与计算，也经常出现在标签里。比如样本编号 `sample-007`，它既有文本，也有数字格式。

```python
sample_name = "sample"
sample_number = 7
label = f"{sample_name}-{sample_number:03d}"
print(label)
```

`03d` 表示用三位整数显示，不足的地方补 `0`。

## 在 lens 里观察

这节课重点看三类结构：

- `Assign`：名字和值的绑定。
- `Call`：字符串方法或 `print()` 调用。
- `JoinedStr`：f-string 生成的字符串结构。

如果你能在树里找到这些节点，变量就不再只是“看起来会变的东西”，而是代码结构的一部分。

## 小练习

练习会让你生成样本编号、整理人名。它们都很短，但很接近以后处理实验记录时会反复用到的小动作。
