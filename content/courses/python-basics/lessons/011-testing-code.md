# 测试代码

## 把期待写下来

测试不是高级阶段才需要的东西。它最朴素的作用是：把“我希望这个函数这样工作”写成可以检查的代码。

```python
def normalize_sequence(sequence):
    return sequence.replace(" ", "").upper()

assert normalize_sequence("at gc") == "ATGC"
```

`assert` 后面是一句期待。如果期待不成立，Python 会抛出错误。

## 可测试的函数通常很清楚

容易测试的函数往往有三个特点：

- 输入明确。
- 返回值明确。
- 不依赖隐藏状态。

这也是为什么前面的练习大多要求你写小函数。它们不只是为了通过检查，更是在训练可维护的写法。

## 判断函数很适合练习测试

```python
def is_even(number):
    return number % 2 == 0
```

这种只返回 `True` 或 `False` 的函数叫 predicate。它很适合用来表达规则，比如“是不是合法碱基”。

## 在 lens 里观察

看 syntax lens 里的 `Assert` 节点。再看 execution flow lens：测试代码本身也是程序的一部分，它会按顺序运行，只是在发现不符合期待时停下来。

## 小练习

最后一课会让你规范化序列，并写一个合法碱基判断函数。它们会把前面学过的字符串、条件判断和函数组织起来。
