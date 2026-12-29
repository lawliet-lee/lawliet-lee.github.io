---
title: "Transformer 与自注意力：让模型真正「看见」上下文"
date: 2026-12-10 20:30:00
categories: 大模型
tags: [Transformer, 自注意力, 注意力机制]
description: "从序列建模的痛点到 Q/K/V、缩放点积注意力与多头机制，梳理 Transformer 的核心直觉与工程细节。"
---

> 2017 年，一篇只有 8 页的论文《Attention Is All You Need》改变了整个 AI 行业。今天几乎所有大语言模型，从 GPT 到 Qwen、从 Claude 到 DeepSeek，都生长在 Transformer 这棵大树上。

这篇文章不堆砌公式，而是沿着「为什么需要它 → 它怎么工作 → 工程上如何取舍」这条线，把 Transformer 的核心讲清楚。

## 一、为什么 RNN 不够用

在 Transformer 之前，处理文本序列的主流方案是 RNN、LSTM 与 GRU。它们有一个共同特点：**按顺序逐个 token 计算**。这带来了两个天然缺陷：

1. **难以并行**：第 t 个词的计算依赖第 t-1 个词的隐藏状态，GPU 的大量算力被闲置。
2. **长距离依赖衰减**：即使有门控机制，信息经过几十上百步的传递后仍然会丢失，模型很难把第 1 个词和第 500 个词直接联系起来。

而语言理解恰恰需要「全局视野」：理解一个代词指代谁、一个术语在文中的定义，都需要同时看到上下文中的所有位置。

## 二、Q / K / V 的直觉

Transformer 的答案是：**让每个 token 直接和序列中所有 token 交互**。它用三个向量描述每个 token：

- **Query（查询）**：我想找什么信息？
- **Key（键）**：我能提供什么特征的索引？
- **Value（值）**：我实际携带的内容是什么？

可以把它想成去图书馆找书：你手里拿着需求（Query），每本书书脊上贴着分类标签（Key），通过比较需求与标签的匹配度，决定从每本书里读多少内容（Value）。

## 三、缩放点积注意力

把上面的直觉写成矩阵运算，就是**缩放点积注意力**（Scaled Dot-Product Attention）：

```text
Attention(Q, K, V) = softmax(Q · Kᵀ / √d_k) · V
```

三个关键细节：

- `Q · Kᵀ`：计算每个 Query 与所有 Key 的点积相似度，得到一个 `seq_len × seq_len` 的分数矩阵。
- `√d_k`：缩放因子，防止维度增大时点积方差过大，导致 softmax 进入梯度极小的饱和区。
- `softmax`：把分数归一化成权重，权重越高的 Value 对当前 token 的输出贡献越大。

下面是一份 PyTorch 风格的最小实现：

```python
import math
import torch
import torch.nn.functional as F


def scaled_dot_product_attention(q, k, v, mask=None):
    # q, k, v: [batch, heads, seq_len, head_dim]
    d_k = q.size(-1)
    scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(d_k)
    if mask is not None:
        scores = scores.masked_fill(mask == 0, float("-inf"))
    weights = F.softmax(scores, dim=-1)
    output = torch.matmul(weights, v)
    return output, weights
```

## 四、多头注意力

只做一次注意力，模型只能学到一种「关联视角」。**多头注意力**（Multi-Head Attention）把 `d_model` 切成 `h` 份，并行计算 `h` 组注意力，再拼接投影回原维度。

- 有的头关注语法结构（主谓关系、修饰关系）；
- 有的头关注指代消解；
- 有的头关注相邻词或标点；
- 有的头学会「抄写」式的位置匹配。

不同头各司其职，最后通过输出投影融合信息。这种「多视角并行」是 Transformer 表达力的重要来源。

## 五、因果掩码与位置编码

原始 Transformer 同时提出了 Encoder 与 Decoder。到了今天的大语言模型，主流是 **Decoder-only** 结构，它有一个非常关键的约束——**因果掩码**（Causal Mask）：

> 预测第 i 个 token 时，只能看到第 1..i 个 token，不能偷看未来。训练和推理都遵循自回归的规则。

另一个问题来自注意力本身：它对输入顺序是「不敏感」的——打乱 token 顺序，结果只会跟着打乱，而不是改变语义。因此必须显式注入位置信息：

| 位置编码方案 | 核心思想 | 特点 |
| --- | --- | --- |
| 正弦/余弦编码 | 固定频率的三角函数 | 无需训练，可外推但效果一般 |
| 可学习位置嵌入 | 每个位置学一个向量 | 简单直接，受最大长度限制 |
| 相对位置（RoPE / ALiBi） | 建模 token 之间的相对距离 | 长度外推更好，当今主流选择 |

其中 **RoPE**（旋转位置编码）已经成为 Qwen、Llama、DeepSeek 等模型的标准配置：它把位置信息编码成复数旋转角度，天然适合表达相对位置，也方便做上下文长度扩展。

## 六、复杂度与工程取舍

自注意力最被诟病的一点是复杂度随序列长度 **平方增长**。下表对比了几类结构的量级（n 为序列长度，d 为维度）：

| 结构 | 每层复杂度 | 最长路径 | 并行能力 |
| --- | --- | --- | --- |
| RNN / LSTM | O(n · d²) | O(n) | 差（按步串行） |
| 卷积（如 CNN） | O(k · n · d²) | O(logₖ n) | 好 |
| Self-Attention | O(n² · d) | O(1) | 极好 |

这也催生了一系列高效注意力研究：滑动窗口注意力、稀疏注意力、FlashAttention（IO 感知的精确加速）、以及基于状态空间模型（如 Mamba）的线性复杂度替代方案。

工程实践中，长上下文并不只是「把长度参数调大」这么简单：

1. **显存占用**：KV Cache 随上下文长度线性增长，长对话会显著推高显存。
2. **注意力效率**：FlashAttention 等内核能减少显存读写，降低长序列的训练/推理成本。
3. **长度外推**：RoPE 可能需要 NTK 缩放、YaRN 等技巧，模型才能在训练长度之外保持稳定。

## 七、写在最后

Transformer 的成功并非某个精妙公式的胜利，而是**架构与硬件趋势的共振**：高度可并行的注意力矩阵，让 GPU 集群的效率被充分释放；海量数据与预训练目标，又把这种架构的表达力转化成了通用能力。

理解 Transformer，不只是记住几张架构图，更是理解「信息如何在序列中流动、如何分配注意力」。这也是理解后续所有大模型技术——从位置编码到 MoE、从 RAG 到 Agent——的基础。

> 注意力就是一切。你关注什么，模型就成为什么。
