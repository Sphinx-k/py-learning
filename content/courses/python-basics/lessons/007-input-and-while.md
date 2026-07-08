# 用户输入和 while 循环

`input()` 让程序在运行时从用户那里获取数据。`while` 循环让代码**一直运行直到条件不再成立**。

## input() 函数

```python
message = input("Tell me something, and I will repeat it back to you: ")
print(message)
```

`input()` 拿回来的一律是**字符串**。需要数字时必须转换：

```python
age = int(input("How old are you? "))
print(f"Next year, you will be {age + 1}.")
```

## while 循环

```python
current_number = 1
while current_number <= 5:
    print(current_number)
    current_number += 1
for 循环知道要跑几次，while 循环跑几次取决于条件什么时候变假。

用户控制退出
python
prompt = "\nTell me something, and I will repeat it back to you:"
prompt += "\nEnter 'quit' to end the program. "

message = ""
while message != "quit":
    message = input(prompt)
    if message != "quit":
        print(message)
```

## break 和 continue

```python
# break：立刻退出整个循环
while True:
    city = input("Enter a city (or 'quit' to stop): ")
    if city == "quit":
        break
    print(f"I'd love to go to {city.title()}!")
Continue：跳过本次循环的剩余部分，回到开头
python
current_number = 0
while current_number < 10:
    current_number += 1
    if current_number % 2 == 0:
        continue    # 偶数跳过，只打印奇数
    print(current_number)
```

## 用 while 处理列表

```python
unconfirmed_users = ["alice", "brian", "candace"]
confirmed_users = []

while unconfirmed_users:
    current_user = unconfirmed_users.pop()
    print(f"Verifying: {current_user.title()}")
    confirmed_users.append(current_user)
```

## 小心无限循环

```python
x = 1
while x <= 5:
    print(x)
    # x += 1  ← 忘了！会永远跑下去
```

按 Ctrl+C 可以中断无限循环。
