# 操作列表

有列表之后，你通常要**遍历**它——对每个元素做同样的事。

## for 循环

```python
magicians = ["alice", "david", "carolina"]
for magician in magicians:
    print(f"{magician.title()}, that was a great trick!")
    print(f"I can't wait to see your next trick, {magician.title()}.\n")

print("Thank you, everyone. That was a great show!")
```

循环里**缩进的代码**每轮都会执行一次；循环结束后**最外层**的代码只运行一次。

## 别忘了冒号

```python
for magician in magicians  # ← 少了冒号！SyntaxError
    print(magician)
```

## 缩进很关键

```python
# 不缩进 → IndentationError
for magician in magicians:
print(magician)

# 多余缩进 → IndentationError
  print("hello")
```

## 数值列表

```python
for value in range(1, 5):
    print(value)   # 1, 2, 3, 4（不包含 5）

numbers = list(range(1, 6))  # [1, 2, 3, 4, 5]
even_numbers = list(range(2, 11, 2))  # [2, 4, 6, 8, 10]
```

## 列表统计

```python
digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
min(digits)  # 0
max(digits)  # 9
sum(digits)  # 45
```

## 切片

```python
players = ["charles", "martina", "michael", "florence", "eli"]
print(players[0:3])  # ['charles', 'martina', 'michael']
print(players[:2])   # 从头到索引 2（不含）
print(players[2:])   # 从索引 2 到末尾
print(players[-3:])  # 最后三个
```

## 复制列表

```python
copy = players[:]  # 真正的复制，两个独立
```

直接写 `copy = players` 不会复制，只是两个标签指向同一个列表。

## 元组

**元组**是不可变的列表，用圆括号：

```python
dimensions = (200, 50)
print(dimensions[0])  # 200
# dimensions[0] = 250  → TypeError
```

虽然不能修改元素，但可以给整个元组变量重新赋值。
