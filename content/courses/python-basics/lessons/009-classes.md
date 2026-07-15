# 类

## 当数据和行为总是一起出现

如果一组数据总是带着同一组动作出现，就可以考虑类。

```python
class Sample:
    def __init__(self, sample_id, organism):
        self.sample_id = sample_id
        self.organism = organism

    def label(self):
        return f"{self.sample_id} ({self.organism})"
```

这里的 `Sample` 不是一个样本，而是“样本应该长什么样”的定义。

## __init__ 负责初始化

`__init__` 在创建实例时运行。它通常把传进来的值保存到 `self` 上。

`self.sample_id` 的意思是：这个具体实例自己的 sample_id。

## 方法是对象自己的动作

`label()` 是一个方法。它可以读取实例属性，并返回一个更适合展示的文本。

类的价值不在于语法更高级，而在于它能把相关的状态和行为放在一起。

## 在 lens 里观察

syntax lens 会显示：

- `ClassDef`：类定义。
- `FunctionDef`：类里的方法。
- `Attribute`：`self.sample_id` 这样的属性访问。

scope lens 则能帮你分清类、方法参数和局部变量的边界。

## 小练习

你会创建一个样本类和一个运行计数器。它们都很小，但足够让你练习属性和方法的基本关系。
