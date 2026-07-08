# if 语句

`if` 让程序能**做判断**——条件为真时执行一段代码，否则跳过或执行另一段。

```python
cars = ["audi", "bmw", "subaru", "toyota"]

for car in cars:
    if car == "bmw":
        print(car.upper())
    else:
        print(car.title())
```

## 条件测试

```python
# 相等
car == "bmw"           # True
# 不等
car != "audi"          # False
# 大于小于
age >= 18
# 多条件
age_0 >= 18 and age_1 >= 18
age_0 >= 18 or age_1 >= 18
# 在列表中
"bmw" in cars          # True
"honda" not in cars    # True
```

## if-elif-else

```python
age = 12
if age < 4:
    price = 0
elif age < 18:
    price = 25
else:
    price = 40
```

`elif` 是"否则如果"——前面的条件不满足时才检查它。你可以用任意多个 `elif`，最后的 `else` 可有可无。

## 用 if 处理列表

```python
requested_toppings = ["mushrooms", "green peppers", "extra cheese"]

for topping in requested_toppings:
    if topping == "green peppers":
        print(f"Sorry, {topping} is out of stock.")
    else:
        print(f"Adding {topping}.")
```

检查列表是否为空：

```python
requested_toppings = []
if requested_toppings:
    for topping in requested_toppings:
        print(f"Adding {topping}.")
else:
    print("Are you sure you want a plain pizza?")
```

空列表在 `if` 中等于 `False`，非空等于 `True`。
