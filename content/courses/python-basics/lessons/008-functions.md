# 函数

你已经用过很多函数了——`print()`、`input()`、`len()`、`range()`。现在学习自己写函数。

## 定义函数

```python
def greet_user():
    """显示简单的问候语。"""
    print("Hello!")

greet_user()
```

`def` 开头，然后是函数名、括号、冒号。缩进的部分是**函数体**。三引号字符串叫 **docstring**——描述函数做什么。

## 传递参数

```python
def greet_user(username):
    print(f"Hello, {username.title()}!")

greet_user("jesse")  # Hello, Jesse!
```

定义时括号里的叫**形参**，调用时传入的叫**实参**。

## 位置实参和关键字实参

```python
# 位置实参：顺序很重要
def describe_pet(animal_type, pet_name):
    print(f"I have a {animal_type} named {pet_name}.")

describe_pet("hamster", "harry")

# 关键字实参：顺序不重要
describe_pet(pet_name="harry", animal_type="hamster")
```

## 默认值

```python
def describe_pet(pet_name, animal_type="dog"):
    print(f"I have a {animal_type} named {pet_name}.")
describe_pet("willie")  # 不传 animal_type，默认用 'dog'
```

有默认值的形参要放在**没有默认值的后面**。

## 返回值

```python
def get_formatted_name(first_name, last_name):
    full_name = f"{first_name} {last_name}"
    return full_name.title()

musician = get_formatted_name("jimi", "hendrix")
print(musician)  # Jimi Hendrix
```

## 传递任意数量的实参

```python
def make_pizza(*toppings):
    print(toppings)

make_pizza("pepperoni")            # ('pepperoni',)
make_pizza("mushrooms", "cheese")  # ('mushrooms', 'cheese')
星号让 Python 把剩余实参收进一个元组。
任意数量的关键字实参
python
def build_profile(first, last, **user_info):
    user_info["first_name"] = first
    user_info["last_name"] = last
    return user_info

profile = build_profile("albert", "einstein",
                         location="princeton", field="physics")
```
