# 列表简介

**列表**是 Python 里最常用的"容器"——它把一组值放在一起，用方括号 `[]` 表示。

```python
bikes = ["trek", "cannondale", "redline", "specialized"]
print(bikes)        # ['trek', 'cannondale', 'redline', 'specialized']
print(bikes[0])     # trek
print(bikes[0].title())  # Trek
print(bikes[-1])    # specialized（倒数第一个）
```

Python 的索引从 **0** 开始。访问最后一个元素用 `-1`。

## 增删改

```python
bikes = ["trek", "cannondale", "redline"]
bikes[0] = "ducati"       # 修改
bikes.append("honda")     # 追加到末尾
bikes.insert(1, "yamaha") # 在位置 1 插入
del bikes[2]               # 删除指定位置
bikes.pop()                # 弹出最后一个，可以存起来
bikes.remove("honda")      # 按值删除
```

## 排序

```python
cars = ["bmw", "audi", "toyota", "subaru"]
cars.sort()                  # 永久排序（原地修改）
cars.sort(reverse=True)       # 倒序
sorted(cars)                  # 临时排序，返回新列表
cars.reverse()                # 反转（不是排序）
len(cars)                     # 列表长度
```

## 注意

访问越界的索引会报 `IndexError`。试一下 `print(bikes[10])`，看看 traceback 告诉你什么。
