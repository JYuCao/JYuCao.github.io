---
title: 从 REINFORCE 到 PPO
description: 从轨迹概率推导策略梯度，理解基线、优势估计与 PPO 的裁剪目标。
label: 第 1 篇
order: 1
---


REINFORCE 用采样得到的轨迹估计策略梯度。每次采样都要与环境交互，能不能用同一批轨迹多更新几次？要回答这个问题，先看梯度公式里哪些量依赖于采样时的策略。

## 从轨迹概率到策略梯度

考虑长度为 $T$ 的有限时域决策过程。策略为 $\pi_\theta(a_t\mid s_t)$，记轨迹为 $\tau$，即时奖励为 $R_t=R(s_t,a_t)$。优化目标是最大化期望折扣回报：

$$
f(\tau)=\sum_{t=0}^{T-1}\gamma^t R_t,\qquad
\eta(\theta)=\mathbb E_{\tau\sim p_\theta}[f(\tau)].
$$

假设初始状态分布、环境转移和奖励函数都不显式依赖于 $\theta$。以离散轨迹为例，先把期望展开成求和，再用对数导数恒等式：

$$
\begin{aligned}
\nabla_\theta\eta(\theta)
&=\sum_\tau \nabla_\theta p_\theta(\tau) f(\tau)\\
&=\sum_\tau p_\theta(\tau)\nabla_\theta\log p_\theta(\tau) f(\tau)\\
&=\mathbb E_{\tau\sim p_\theta}
  [\nabla_\theta\log p_\theta(\tau) f(\tau)].
\end{aligned}
$$

轨迹概率可以分解为

$$
p_\theta(\tau)=\rho_0(s_0)\prod_{t=0}^{T-1}
\pi_\theta(a_t\mid s_t)P(s_{t+1}\mid s_t,a_t).
$$

对数把乘积变成求和。对 $\theta$ 求导时，初始分布和环境转移两项消失，因此不必知道环境转移概率的具体形式。记 $Z_t=\nabla_\theta\log\pi_\theta(a_t\mid s_t)$，有

$$
\nabla_\theta\eta(\theta)
=\mathbb E_{\tau\sim p_\theta}\left[
\sum_{t=0}^{T-1}Z_t f(\tau)\right].
$$

## 为什么可以减去基线？

固定状态 $s$，在当前策略下对动作取期望：

$$
\begin{aligned}
\mathbb E[Z_t\mid s_t=s]
&=\sum_a \pi_\theta(a\mid s)\nabla_\theta\log\pi_\theta(a\mid s)\\
&=\nabla_\theta \sum_a \pi_\theta(a\mid s)=0.
\end{aligned}
$$

单个动作的梯度可能很大，按策略概率加权后才会相互抵消。因此，只要基线 $B(s_t)$ 与当前采到的动作无关，就有

$$
\mathbb E[Z_t B(s_t)]
=\mathbb E_{s_t}[B(s_t)\mathbb E[Z_t\mid s_t]]=0.
$$

同样，采样 $a_t$ 前已经取得的奖励在给定历史后都是已知量。把它们从回报中去掉也不会改变梯度期望。定义从当前时刻开始的回报（Reward-to-Go）：

$$
G_t = \sum_{j=t}^{T-1} \gamma^{j-t}R_j.
$$

于是可以把梯度写成

$$
\nabla_\theta\eta(\theta)=
\mathbb E_{\tau\sim p_\theta}\left[
\sum_{t=0}^{T-1}\gamma^t Z_t \big(G_t-B(s_t)\big)\right].
$$

## 带基线的 REINFORCE

1. 按当前策略采样一批轨迹，从后向前递推 $G_t=R_t+\gamma G_{t+1}$，终止时 $G_T=0$。
2. 用状态价值网络预测回报。一个常用的拟合目标是最小化 $\sum_{\tau,t}(G_t-B(s_t))^2$。
3. 用 $\hat A_t=G_t-B(s_t)$ 估计优势。更新策略时把优势当作常量，按上式估计梯度并做梯度上升。
4. 用更新后的策略重新采样。

直观地说，同样得到 5 分，在平均能得 8 分的状态下和平均只能得 2 分的状态下，意味着相反的调整方向。合适的基线可以降低梯度估计的方差。

## PPO 如何复用一批轨迹？

### 动作概率比

把采集这批数据的策略固定为 $\pi_{\mathrm{old}}$，用新旧策略对同一个动作赋予的概率之比衡量变化：

$$
r_t(\theta)=
\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{old}}(a_t\mid s_t)}.
$$

第一次更新前 $r_t=1$。后续更新仍然使用采样时保存的旧概率作分母。对固定状态，这个比值可以修正动作分布的变化，但没有校正整条轨迹的状态访问分布。于是下面的目标是局部代理目标。

### 优势估计与裁剪

采用 [PPO 论文第 3 节](https://arxiv.org/pdf/1707.06347) 的样本平均记号，策略希望最大化

$$
L^{\mathrm{CLIP}}(\theta)=\widehat{\mathbb E}_t\left[
\min\left(
r_t(\theta)\hat A_t,\,
\operatorname{clip}(r_t(\theta),1-\epsilon,1+\epsilon)\hat A_t
\right)\right].
$$

取 $\epsilon=0.2$，先看两种情况。

| 优势 | 概率比 | 未裁剪项 | 裁剪项 | 取较小值 |
|---|---:|---:|---:|---:|
| $+2$ | 1.5 | 3.0 | 2.4 | 2.4 |
| $-2$ | 0.6 | −1.2 | −1.6 | −1.6 |

正优势动作的概率比超过 1.2 后，继续增大它没有额外收益。负优势动作同理，概率比低于 0.8 后，继续减小它也没有额外收益。反方向的变化仍会受到惩罚。裁剪作用于目标函数，实际更新后的概率比仍可能落在区间外。

## PPO 训练流程

1. 使用旧策略采样，保存状态、动作、奖励和动作的对数概率。
2. 计算回报并估计优势，固定这批数据对应的优势估计。
3. 将轨迹拆成小批次，计算概率比，进行多轮策略和价值函数更新。若优化器执行最小化，策略损失取 $-L^{\mathrm{CLIP}}$。
4. 将更新后的策略作为下一轮采样策略，重新收集轨迹。

下一篇讨论另一种利用交互数据的方式。[Dreamer](/notes/rl/dreamer/) 先学习环境的动态模型，再用它生成新的想象轨迹。
