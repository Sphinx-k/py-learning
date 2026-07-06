# Visualization Lenses Backlog

右侧 visualization panel 是一个可切换的 lens container。每个 lens 都从不同角度解释当前代码。MVP 只实现 syntax structure lens，但架构要允许后续继续添加新 lens。

## MVP Lens

### Syntax Structure Lens

目的：

展示代码“由什么构成”。

示例：

- function definition
- parameter
- assignment
- call
- expression
- loop
- conditional
- import
- return statement

为什么先做它：

- 可以基于 Python AST parsing 实现。
- 不需要执行用户代码，风险更低。
- 能帮助初学者看到 Python 程序的骨架。
- 能为后续 lens 建立稳定的数据结构基础。

早期行为：

- 解析当前 editor content。
- 返回结构化 tree 或 outline。
- 尽可能根据光标或选中行高亮对应节点。
- 在合适的位置用友好标签替代原始 AST class name。

## Deferred Lenses

### Scope And Variables Lens

目的：

展示变量在哪里存在、什么时候被创建、哪些代码能访问它。

可能功能：

- global scope 与 function scope
- function 内部 local variables
- function parameters
- variable lifetime
- mutable object references
- shadowing 和 name conflicts

价值：

它能直接解决初学者常见困惑：为什么一个变量在这里能用、在那里不能用。

### Execution Flow Lens

目的：

展示代码如何随时间运行。

可能功能：

- step execution 的当前行
- function call 和 return path
- loop iterations
- conditional branches
- stack frames
- 简单 timeline 或 storyboard

价值：

它能让“程序按时间一步步执行”这件事变得可见。这可能会是最强的教学 lens 之一，但它依赖安全、可控的 execution system，所以应当排在初始架构之后。

### Bioinformatics Data Flow Lens

目的：

展示生物学数据如何在代码和分析步骤中流动。

可能示例：

- FASTA sequence input 到 sequence statistics
- FASTQ reads 到 quality filtering
- expression matrix 到 normalization 和 clustering
- variant table 到 filtering 和 annotation
- pipeline stages 作为 data transformations

价值：

它可以成为 bioinformatics 学习路径的标志性功能。等课程系统和 Python execution foundation 稳定后，再把它引入 domain-specific lessons。

## Future Lens Ideas

以下想法还不是已批准 scope，但应该保留，供未来继续探索：

- Error explanation lens：把 traceback 行、代码结构和可能原因连接起来
- Module relationship lens：展示 import、文件、package 和 dependency relationship
- Algorithm complexity lens：解释 loop、nested loop 和粗略 time/space complexity
- Type and object lens：展示 object type、method、attribute 和 class relationship
- Test lens：展示 tests 如何覆盖 function 和 branch
- Refactor lens：提示 extract function、rename variable 或简化结构
