# 文件和异常

## 读取整个文件

```python
from pathlib import Path

path = Path("pi_digits.txt")
contents = path.read_text()
print(contents)
```

`Path` 帮你处理不同操作系统的路径差异。最好把文件路径中的 `\` 换成 `/`。

## 逐行读取

```python
path = Path("pi_digits.txt")
contents = path.read_text()
lines = contents.splitlines()
for line in lines:
    print(line)
```

## 写入文件

```python
path = Path("programming.txt")
path.write_text("I love programming!")
```

## 异常

异常让你的程序在出错时不会直接崩溃，而是优雅地处理：

```python
try:
    print(5 / 0)
except ZeroDivisionError:
    print("You can't divide by zero!")
```

### 完整结构

```python
try:
    answer = int(input("Give me a number to divide 10: "))
except ValueError:
    print("That's not a number.")
else:
    # 只有 try 没出错才执行
    print(10 / answer)
```

## 存储数据 —— JSON

```python
import json
from pathlib import Path

numbers = [2, 3, 5, 7, 11]
path = Path("numbers.json")
path.write_text(json.dumps(numbers))

# 读回来
contents = path.read_text()
numbers = json.loads(contents)
print(numbers)  # [2, 3, 5, 7, 11]
```
