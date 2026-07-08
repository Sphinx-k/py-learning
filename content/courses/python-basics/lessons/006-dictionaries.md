# 字典

**字典**（dict）是 Python 里第二个重要的容器。列表用数字索引来取元素，字典用**键**来取**值**。

```python
alien_0 = {"color": "green", "points": 5}
print(alien_0["color"])   # green
print(alien_0["points"])  # 5
```

## 增删改

```python
alien_0["x_position"] = 0   # 添加
alien_0["color"] = "yellow" # 修改
del alien_0["points"]        # 删除
```

## 遍历

```python
user = {"username": "efermi", "first": "enrico", "last": "fermi"}

for key, value in user.items():
    print(f"Key: {key}, Value: {value}")

for key in user.keys():      # 也可直接 for key in user:
    print(key)

for value in user.values():
    print(value)
```

## get() 方法

直接访问不存在的键会报 `KeyError`。用 `get()` 可以安全地设默认值：

```python
point_value = alien_0.get("points", "No point value assigned.")
```

## 嵌套

把列表放进字典、把字典放进列表、把字典放进字典——这些组合起来就能描述真实世界的复杂数据：

```python
aliens = [
    {"color": "green", "points": 5},
    {"color": "yellow", "points": 10},
    {"color": "red", "points": 15},
]

# 字典里存列表
pizza = {
    "crust": "thick",
    "toppings": ["mushrooms", "extra cheese"],
}
```
