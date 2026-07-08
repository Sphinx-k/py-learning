# 变量和简单的数据类型

在上一课中，你运行了一个只有两行的函数。现在退一步：Python 程序的基本建筑材料是**变量**和**数据类型**。理解这些之后，写函数会自然得多。

## 变量是标签

```python
message = "Hello Python world!"
print(message)
```

变量 `message` 是一个标签，它指向一段文本 `"Hello Python world!"`。可以随时给变量换个新标签：

```python
message = "Hello Python world!"
print(message)
message = "Hello Python Crash Course reader!"
print(message)
```

Python 始终输出变量当前指向的值。第二个 `print` 输出的是 `Hello Python Crash Course reader!`。

### 变量命名规则

- 只能包含字母、数字和下划线，不能以数字开头。
- 不能包含空格，用下划线分隔单词：`greeting_message`。
- 不要用 `print`、`def` 等 Python 关键字作为变量名。
- 选简短又有描述性的名称：`name` 比 `n` 好，`student_name` 比 `s_n` 好。

### 试试看

故意把 `print(message)` 写成 `print(mesage)`，运行它。你会看到 `NameError`——Python 告诉你这个名字它不认识。这是你的第一个 traceback。养成读 traceback 的习惯很重要：它会告诉你哪一行出错了、为什么。

## 字符串

**字符串**就是一串字符。在 Python 里，用单引号或双引号括起来的内容就是字符串。

```python
name = "ada lovelace"
print(name.title())    # Ada Lovelace
print(name.upper())    # ADA LOVELACE
print(name.lower())    # ada lovelace
```

`.title()`、`.upper()`、`.lower()` 这些叫**方法**——可以理解为字符串这个对象自带的"操作"。

### f-string：在字符串里嵌入变量

```python
first_name = "ada"
last_name = "lovelace"
full_name = f"{first_name} {last_name}"
print(f"Hello, {full_name.title()}!")
```

`f` 开头的字符串叫 f-string，大括号里的变量会被替换成它的值。

## 数

```python
# 整数
print(2 + 3)    # 5
print(3 ** 2)   # 9（乘方）

# 浮点数（带小数点的数）
print(0.1 + 0.2)  # 0.30000000000000004

# 下划线让大数更好读
universe_age = 14_000_000_000
```

## 注释

```python
# 用一个 # 开头，这一行剩下的部分就是注释
name = "Python"  # 也可以写在代码后面
```

好的注释解释**为什么**这样写，而不是重复代码的意思。
