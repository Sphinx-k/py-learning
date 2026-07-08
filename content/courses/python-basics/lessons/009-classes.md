# 类

**类**让你把数据和操作数据的方法打包在一起。类就像模板，**实例**是用模板造出来的具体对象。

## 创建类

```python
class Dog:
    """一次模拟小狗的简单尝试。"""

    def __init__(self, name, age):
        self.name = name
        self.age = age

    def sit(self):
        print(f"{self.name} is now sitting.")

    def roll_over(self):
        print(f"{self.name} rolled over!")
```

`__init__()` 是初始化方法——每次用类创建实例时自动调用。`self` 指向当前实例本身。

## 创建实例

```python
my_dog = Dog("Willie", 6)
print(f"My dog's name is {my_dog.name}.")
my_dog.sit()
```

## 继承

子类从父类**继承**属性和方法：

```python
class ElectricCar(Car):
    def __init__(self, make, model, year, battery_size=40):
        super().__init__(make, model, year)
        self.battery_size = battery_size

    def describe_battery(self):
        print(f"This car has a {self.battery_size}-kWh battery.")
```

`super().__init__()` 调用父类的 `__init__()`，然后子类再加上自己的属性。

## 导入类

```python
from car import Car, ElectricCar  # 导入指定类
from car import *                  # 导入所有类（不推荐）
import car                        # 导入整个模块
```

把类放在单独的文件里，然后导入，是组织大型项目的基础。
