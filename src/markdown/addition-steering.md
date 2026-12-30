# Can we use correct answers to fix incorrect answers?

By Joe Vero, December 29, 2026. This is the Markdown version of https://vero.dev/blog/addition-steering

The text and captions are the author's. Under each figure, the quoted description was written by Claude, and the tables after it hold the data behind the figure. Tables that don't follow a figure are the author's.

## Introduction

Large Language Models are oftentimes wrong, and we want them to be right. To figure out how to make them right, we must first understand why they're wrong, and how they're wrong, which turn out to be separate questions. To start, it would be nice to use something that can be verifiably right. Addition is a simple, well-defined problem that small models occasionally struggle with. For the purpose of this post we will focus on the addition of two, two digit numbers. As you'll see below, once you know how the model is wrong, you can point it in generally the right direction. Interestingly, what the direction means on layer 16 is different than what the direction means on layer 20.

Using Qwen2.5-0.5B[^1], I asked it 8100 prompts across every combination of `[10, 99]` + `[10, 99]`, and tracked whether it gave correct or incorrect answers, spanning `[20, 198]`. An example prompt is given below: it is admittedly a silly prompt because I was trying various examples of prompts on Qwen2.0-0.5B, but once I started getting results, I kept the silly prompt for consistency. The only values that varied were the ones in the penultimate line, wrapped with { }, for visualization.

```text
You are a model, tasked with a globally important task of adding 2 numbers. Examples are done below. Make sure you're coherent and don't put two +'s next to each other. Everyone believes in you.
Expression: 54 + 81
Result:135
Expression: 19 + 66
Result:85
Expression: 93 + 16
Result:109
Expression: 70 + 49
Result:119
Expression: 53 + 38
Result:91
Expression: 79 + 66
Result:145
Expression: 17 + 46
Result:63
Expression: 83 + 28
Result:111
Expression: 47 + 24
Result:71
Expression: 73 + 13
Result:86
Expression: {20} + {21}
Result:
```

Answers are generated using teacher forcing, for efficiency, but result in an equivalent evaluation of correctness. The orange dots below shows the pairs of values that result in an incorrect answer. It's worth saying that even a tiny Large Language Model is still quite accurate at two digit arithmetic. Overall Qwen gives 333 incorrect responses over all 8100, giving an accuracy of $\frac{8100-333}{8100} = 96\%$.

## What goes wrong?

**Figure 1**

> Figure description (by Claude): Two scatter plots of operand pairs (x, y) the model gets wrong. For sums below 100, errors cluster along diagonals of constant sum. For sums of 100 or more, errors are more scattered.

Data: wrong pairs with a true sum below 100 (110): 10+80, 10+82, 10+84, 11+68, 11+80, 11+82, 12+80, 12+82, 13+17, 13+27, 13+80, 13+82, 14+82, 15+75, 19+20, 19+30, 20+39, 20+59, 20+69, 20+78, 20+79, 21+68, 21+72, 21+78, 22+71, 22+72, 23+27, 23+72, 24+66, 25+55, 25+65, 25+66, 26+45, 26+54, 26+55, 26+64, 26+65, 27+53, 27+54, 27+63, 27+64, 28+62, 30+59, 30+68, 30+69, 31+28, 31+68, 35+55, 36+54, 37+43, 37+53, 37+54, 38+11, 38+21, 39+20, 39+30, 40+38, 40+39, 40+58, 40+59, 41+28, 41+38, 41+57, 41+58, 46+14, 46+24, 46+44, 47+43, 48+11, 48+43, 49+30, 53+27, 53+37, 54+26, 54+37, 57+32, 57+41, 57+42, 58+11, 58+31, 58+40, 58+41, 59+10, 59+20, 59+30, 59+40, 61+38, 66+14, 67+22, 67+32, 68+11, 68+31, 69+30, 73+25, 73+26, 74+15, 74+25, 76+23, 77+21, 77+22, 78+11, 78+21, 79+20, 84+15, 85+14, 86+13, 87+11, 87+12, 88+11, 89+10

Data: wrong pairs with a true sum of 100 or more (223): 11+90, 11+92, 12+90, 12+92, 13+90, 13+92, 13+97, 14+96, 18+82, 20+80, 20+82, 21+80, 21+82, 21+84, 21+90, 21+92, 22+80, 22+82, 22+90, 22+91, 23+80, 23+82, 23+90, 23+92, 24+82, 26+74, 26+80, 26+82, 26+94, 27+73, 27+74, 27+83, 28+82, 29+72, 30+80, 30+82, 31+72, 31+80, 31+82, 31+84, 31+90, 31+92, 32+80, 32+82, 32+90, 32+91, 33+80, 33+82, 33+90, 34+66, 34+86, 34+90, 35+65, 35+66, 37+63, 37+64, 37+90, 38+62, 38+63, 39+61, 39+62, 41+69, 41+72, 41+90, 41+99, 42+90, 42+91, 43+67, 43+69, 43+72, 43+90, 43+91, 43+97, 43+99, 44+91, 44+96, 44+99, 45+65, 46+94, 51+69, 55+65, 56+65, 56+67, 56+69, 57+67, 57+81, 58+81, 58+91, 59+90, 61+39, 62+39, 63+37, 66+75, 69+90, 71+39, 71+90, 71+99, 72+98, 73+37, 73+40, 73+45, 73+50, 73+82, 73+90, 73+91, 73+92, 74+54, 74+55, 74+64, 74+65, 74+84, 74+85, 74+90, 74+96, 74+97, 74+98, 76+90, 76+96, 76+97, 76+98, 77+90, 77+94, 77+96, 77+97, 77+98, 77+99, 78+97, 78+98, 78+99, 79+98, 81+49, 81+59, 81+99, 82+74, 82+76, 83+27, 83+37, 83+46, 83+66, 83+75, 83+76, 84+65, 84+69, 84+72, 84+74, 84+75, 84+76, 84+85, 85+54, 85+70, 85+72, 85+73, 85+74, 85+75, 85+76, 85+78, 85+79, 85+84, 85+96, 86+43, 86+66, 86+68, 86+69, 86+70, 86+72, 86+73, 86+76, 86+78, 86+79, 86+95, 86+96, 86+97, 86+98, 87+70, 87+72, 87+79, 87+96, 87+97, 87+98, 87+99, 88+21, 88+41, 88+51, 88+70, 88+71, 88+97, 88+98, 89+70, 89+96, 89+98, 89+99, 91+39, 91+59, 91+81, 91+83, 91+87, 92+18, 92+82, 92+84, 92+86, 92+87, 92+94, 93+27, 93+37, 93+83, 93+85, 94+26, 94+74, 94+84, 94+85, 95+83, 95+84, 96+14, 96+82, 96+83, 96+97, 97+81, 97+82, 97+98, 98+11, 98+81, 99+70, 99+80

I split the mistakes by whether the true sum is 2 or 3 digits to emphasize a particular distinction between them. When the true sum is less than 100, errors mainly occur on the diagonals of constant $x + y$, whose sums are close to a multiple of 10. For sums ≥ 100, the model was less accurate overall. Figure 2 visualizes this concretely, showing the ones digit of the true values where Qwen makes arithmetic mistakes. The rest of the work is dedicated to better understanding the mechanism of why the carry failures happen, and whether they can be fixed.

**Figure 2**

> Figure description (by Claude): Bar charts of the ones digit of the true sum for wrong answers. Below 100, most errors have a ones digit of 9 or 0. At 100 and up, errors are spread over all digits, with peaks at 0 and 9.

| Ones digit of the true sum | Wrong answers, sum < 100 | Wrong answers, sum ≥ 100 |
| --- | --- | --- |
| 0 | 25 | 46 |
| 1 | 10 | 21 |
| 2 | 2 | 16 |
| 3 | 4 | 28 |
| 4 | 3 | 17 |
| 5 | 2 | 20 |
| 6 | 1 | 14 |
| 7 | 0 | 7 |
| 8 | 10 | 21 |
| 9 | 53 | 33 |

Figure 3 here shows the error *rate* as a function of the sum. Yes, I do notice that the larger values have a higher error rate than the transition from 2 digit to 3 digit, but that is Future Work™️. The jump from two digit to three digit is a very tractable problem to understand.

**Figure 3**

> Figure description (by Claude): Histogram of error rate against true sum in bins of 10. About 9% for sums of 90 to 99, against under 3% for 80 to 89 and about 4% for 100 to 109. The highest rate, about 15%, is near 170 to 180.

| True sum | Error rate |
| --- | --- |
| 20 to 29 | 0.0% |
| 30 to 39 | 1.3% |
| 40 to 49 | 1.2% |
| 50 to 59 | 1.7% |
| 60 to 69 | 1.1% |
| 70 to 79 | 1.8% |
| 80 to 89 | 2.8% |
| 90 to 99 | 8.7% |
| 100 to 109 | 4.4% |
| 110 to 119 | 3.8% |
| 120 to 129 | 3.2% |
| 130 to 139 | 2.3% |
| 140 to 149 | 2.2% |
| 150 to 159 | 6.3% |
| 160 to 169 | 5.8% |
| 170 to 179 | 14.7% |
| 180 to 189 | 11.0% |
| 190 to 199 | 4.4% |

The jump in error rate, right below 100, suggests that a major source of error is the boundary between two and three digit numbers, denoted by the squares in the top left and bottom right corners of figure 4. In those cases, the model output a 9 when it should have output a 1, and vice versa. If we focus on the samples the model *does* get correct, at what layer can we linearly decode particular properties of the answer, such that we can see what "correct behavior" looks like? Secondly, can we use that correct behavior to fix the residual streams that end up incorrect, or is that signal correlation rather than causation?

**Figure 4**

> Figure description (by Claude): Heatmap of true first digit against output first digit for wrong answers, log color scale. The corners where 1 and 9 are swapped stand out.

Data: number of wrong answers:

| Output first digit \ True first digit | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 152 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 33 |
| 2 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 |
| 4 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| 5 | 2 | 0 | 0 | 2 | 0 | 1 | 0 | 0 | 0 |
| 6 | 0 | 0 | 0 | 0 | 5 | 0 | 2 | 0 | 0 |
| 7 | 4 | 0 | 0 | 0 | 0 | 4 | 0 | 9 | 4 |
| 8 | 21 | 0 | 0 | 0 | 0 | 0 | 8 | 0 | 28 |
| 9 | 43 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 0 |

## Finding the signal

Qwen2.5-0.5B is a 24 layer model with a `hidden_size` of 896, which gives us 24 potential places to probe for linearly decodable intent. For each of the 24 layers, I trained a logistic regression classifier. The inputs were limited to residual streams that ultimately resulted in correct values, represented as the raw 896 dimension vectors. I limited the labels to two classes, based on the correct response C, where 0 : C < 100 and 1: C ≥ 100. The model scores > 0.999 around layer 16 on the test set. The intent to output a "1" as the first token is clearly decodable, and increases through the layers, before plateauing at layer 16.[^2]

**Figure 5**

> Figure description (by Claude): Linear probe accuracy by layer. Rises from 0.6 (the majority-class baseline) at layer 0 to about 0.97 by layers 9 to 13 and at least 0.998 from layer 16.

| Layer | Probe score | 95% interval |
| --- | --- | --- |
| 0 | 0.5972 | 0.5726 to 0.6213 |
| 1 | 0.7523 | 0.7302 to 0.7731 |
| 2 | 0.7767 | 0.7553 to 0.7967 |
| 3 | 0.8320 | 0.8126 to 0.8498 |
| 4 | 0.8867 | 0.8700 to 0.9016 |
| 5 | 0.8919 | 0.8755 to 0.9064 |
| 6 | 0.9318 | 0.9182 to 0.9433 |
| 7 | 0.9530 | 0.9413 to 0.9625 |
| 8 | 0.9659 | 0.9557 to 0.9738 |
| 9 | 0.9704 | 0.9607 to 0.9777 |
| 10 | 0.9704 | 0.9607 to 0.9777 |
| 11 | 0.9659 | 0.9557 to 0.9738 |
| 12 | 0.9723 | 0.9629 to 0.9794 |
| 13 | 0.9678 | 0.9578 to 0.9755 |
| 14 | 0.9781 | 0.9696 to 0.9843 |
| 15 | 0.9820 | 0.9741 to 0.9875 |
| 16 | 0.9994 | 0.9964 to 0.9999 |
| 17 | 0.9987 | 0.9953 to 0.9996 |
| 18 | 0.9994 | 0.9964 to 0.9999 |
| 19 | 0.9987 | 0.9953 to 0.9996 |
| 20 | 1.0000 | 0.9975 to 1.0000 |
| 21 | 0.9994 | 0.9964 to 0.9999 |
| 22 | 1.0000 | 0.9975 to 1.0000 |
| 23 | 1.0000 | 0.9975 to 1.0000 |

Looking at six of the decision functions plotted as a function of the true sum, a few patterns emerge. First is that in early layers you can see that the decision function score encodes something more correlated with the magnitude rather than the "3-digitness" of the result. This is interesting! It suggests that, in earlier layers its base-ness isn't as linearly decodable, but is more faithfully represented on a gradient. The score clearly increases with the true sum value, but the relationship is monotonic, even though the output is a token decision, as is visualized in layer 23's step-like curve. To test whether the model actually uses this direction, I decided to see if steering the residual stream directly along this direction also changes the output. The score value is $\langle w, r \rangle + b$, where $w$ is the logistic regression coefficients, $r$ is the residual vector, and $b$ is the bias. The Cauchy-Schwarz Inequality tells us that $|\langle w, r\rangle| \leq ||w|| ||r||$[^3], where they're only equal when $r$ and $w$ are parallel. Therefore, pushing the residual along the direction of w is how you'd most efficiently change the score, for a fixed steering magnitude.

**Figure 6** shows the score function for both correct and incorrect results, as a function of the true sum value. I scaled the plots by the standard deviation of the distribution of the correct output's scores.

> Figure description (by Claude): Layer 2: probe score against true sum, a broad, noisy, roughly linear increase. Layer 10: probe score against true sum, a tight, nearly straight line crossing zero at 100. Layer 14: probe score against true sum, still close to a straight line crossing zero at 100. Layer 16: probe score against true sum, a gentle S shape that crosses zero at 100. Layer 20: probe score against true sum, close to a step at 100, with two noisy, roughly flat levels on either side. Layer 23: probe score against true sum, a sharp step at 100. The individual points are not listed here.

## Steering

To see if the model actually uses this direction to actually encode intent, we're doing the obvious experiment: hold everything else constant, and push along the direction that the logistic regression classifier dictates. To push along that direction, I set up transformer_lens hooks

```python
def make_hook(alpha, what):
    def scale_residual(activation,hook=None):
        activation[:, -1, :] += alpha * what * torch.norm(activation[:, -1, :], dim=-1, keepdim=True)
        return activation
    return scale_residual
```

At the last token before the model's response ":", I steer the model from \[-1, 1\] through layers \[14, 22\]. To characterize the effect of this steering, the plot below shows the accuracy of the borderline cases.

**Figure 7** depicts the effect of the steering vectors associated with the logistic regression classifier trained on correct samples of the corresponding layer. The x-axis is the relative magnitude alpha of the shift such that the residual is shifted by   $r_{steered}(\alpha) = r + \alpha \;\hat{w}\;||r||$

I multiplied by $||r||$ because alpha is "scaleless", $\hat{w}$ is a unit vector, and r scales with depth, and I didn't want the shift to be drowned out by the scale of the input domain.

> Figure description (by Claude): Percent of originally right answers still right against alpha, layers 14 to 22, split at 100. Later layers break only when pushed toward the 100 line; earlier layers break in both directions for sums below 100. The panels are the tables below, in order: left, right.

Data: answers still right (%), Sum < 100 (100 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 79.0 | 100.0 | 99.0 | 100.0 |
| -0.9 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 82.0 | 100.0 | 100.0 | 100.0 |
| -0.8 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 85.0 | 100.0 | 100.0 | 100.0 |
| -0.7 | 7.0 | 4.0 | 0.0 | 2.0 | 0.0 | 90.0 | 100.0 | 100.0 | 100.0 |
| -0.6 | 24.0 | 23.0 | 6.0 | 6.0 | 5.0 | 93.0 | 100.0 | 100.0 | 100.0 |
| -0.5 | 54.0 | 50.0 | 24.0 | 41.0 | 49.0 | 94.0 | 100.0 | 100.0 | 100.0 |
| -0.4 | 71.0 | 78.0 | 52.0 | 61.0 | 72.0 | 95.0 | 99.0 | 100.0 | 100.0 |
| -0.3 | 87.0 | 86.0 | 66.0 | 81.0 | 83.0 | 95.0 | 99.0 | 100.0 | 100.0 |
| -0.2 | 92.0 | 89.0 | 83.0 | 90.0 | 91.0 | 96.0 | 99.0 | 100.0 | 100.0 |
| -0.1 | 96.0 | 94.0 | 90.0 | 94.0 | 95.0 | 98.0 | 99.0 | 100.0 | 100.0 |
| 0.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 95.0 | 95.0 | 91.0 | 94.0 | 93.0 | 88.0 | 86.0 | 89.0 | 89.0 |
| 0.2 | 92.0 | 90.0 | 82.0 | 85.0 | 81.0 | 61.0 | 60.0 | 77.0 | 71.0 |
| 0.3 | 86.0 | 83.0 | 75.0 | 78.0 | 53.0 | 8.0 | 14.0 | 56.0 | 26.0 |
| 0.4 | 84.0 | 75.0 | 51.0 | 48.0 | 15.0 | 0.0 | 2.0 | 23.0 | 0.0 |
| 0.5 | 75.0 | 57.0 | 27.0 | 19.0 | 3.0 | 0.0 | 0.0 | 3.0 | 0.0 |
| 0.6 | 72.0 | 37.0 | 18.0 | 10.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.7 | 60.0 | 8.0 | 17.0 | 6.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.8 | 39.0 | 1.0 | 16.0 | 7.0 | 1.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.9 | 20.0 | 1.0 | 16.0 | 9.0 | 2.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 1.0 | 3.0 | 0.0 | 15.0 | 10.0 | 5.0 | 0.0 | 0.0 | 0.0 | 0.0 |

Data: answers still right (%), Sum ≥ 100 (100 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 3.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.9 | 5.0 | 9.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.8 | 11.0 | 11.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.7 | 16.0 | 12.0 | 1.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.6 | 27.0 | 35.0 | 9.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.5 | 41.0 | 54.0 | 20.0 | 4.0 | 0.0 | 0.0 | 0.0 | 1.0 | 0.0 |
| -0.4 | 75.0 | 70.0 | 38.0 | 36.0 | 9.0 | 2.0 | 2.0 | 21.0 | 6.0 |
| -0.3 | 88.0 | 86.0 | 56.0 | 67.0 | 54.0 | 35.0 | 30.0 | 55.0 | 44.0 |
| -0.2 | 94.0 | 93.0 | 84.0 | 87.0 | 79.0 | 65.0 | 60.0 | 79.0 | 79.0 |
| -0.1 | 97.0 | 96.0 | 93.0 | 95.0 | 93.0 | 90.0 | 89.0 | 93.0 | 93.0 |
| 0.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.2 | 100.0 | 100.0 | 100.0 | 99.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.3 | 100.0 | 100.0 | 100.0 | 99.0 | 100.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.4 | 100.0 | 100.0 | 100.0 | 98.0 | 99.0 | 100.0 | 100.0 | 100.0 | 100.0 |
| 0.5 | 100.0 | 100.0 | 98.0 | 97.0 | 97.0 | 100.0 | 99.0 | 100.0 | 100.0 |
| 0.6 | 100.0 | 100.0 | 98.0 | 95.0 | 96.0 | 100.0 | 96.0 | 100.0 | 100.0 |
| 0.7 | 100.0 | 100.0 | 96.0 | 93.0 | 94.0 | 100.0 | 96.0 | 100.0 | 100.0 |
| 0.8 | 100.0 | 100.0 | 94.0 | 91.0 | 93.0 | 100.0 | 96.0 | 100.0 | 100.0 |
| 0.9 | 100.0 | 98.0 | 90.0 | 91.0 | 93.0 | 100.0 | 96.0 | 100.0 | 100.0 |
| 1.0 | 100.0 | 98.0 | 88.0 | 90.0 | 93.0 | 100.0 | 96.0 | 100.0 | 100.0 |

**Figure 8** performs a similar perturbation as figure 7 except the vectors point in 8 random directions.

> Figure description (by Claude): Same measure for layers 16 and 20, with the steering vector in blue and 8 random directions in gray. At layer 20 and alpha of 0.4 toward the line, the steering vector leaves 2% right and every random direction leaves at least 93%. The panels are the tables below, in order: top left, top right, bottom left, bottom right.

Data: answers still right (%), Layer 16, Sum < 100 (100 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 17.0 | 49.0 |
| -0.9 | 0.0 | 17.0 | 65.0 |
| -0.8 | 0.0 | 21.0 | 74.0 |
| -0.7 | 0.0 | 36.0 | 82.0 |
| -0.6 | 6.0 | 47.0 | 91.0 |
| -0.5 | 24.0 | 62.0 | 96.0 |
| -0.4 | 52.0 | 74.0 | 96.0 |
| -0.3 | 66.0 | 83.0 | 97.0 |
| -0.2 | 83.0 | 87.0 | 99.0 |
| -0.1 | 90.0 | 96.0 | 100.0 |
| 0.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 91.0 | 97.0 | 99.0 |
| 0.2 | 82.0 | 89.0 | 98.0 |
| 0.3 | 75.0 | 81.0 | 95.0 |
| 0.4 | 51.0 | 72.0 | 94.0 |
| 0.5 | 27.0 | 63.0 | 92.0 |
| 0.6 | 18.0 | 46.0 | 90.0 |
| 0.7 | 17.0 | 34.0 | 89.0 |
| 0.8 | 16.0 | 24.0 | 87.0 |
| 0.9 | 16.0 | 6.0 | 88.0 |
| 1.0 | 15.0 | 3.0 | 82.0 |

Data: answers still right (%), Layer 16, Sum ≥ 100 (100 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 34.0 | 89.0 |
| -0.9 | 0.0 | 53.0 | 92.0 |
| -0.8 | 0.0 | 61.0 | 95.0 |
| -0.7 | 1.0 | 68.0 | 96.0 |
| -0.6 | 9.0 | 74.0 | 98.0 |
| -0.5 | 20.0 | 80.0 | 98.0 |
| -0.4 | 38.0 | 90.0 | 99.0 |
| -0.3 | 56.0 | 94.0 | 99.0 |
| -0.2 | 84.0 | 98.0 | 100.0 |
| -0.1 | 93.0 | 98.0 | 100.0 |
| 0.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 100.0 | 98.0 | 100.0 |
| 0.2 | 100.0 | 96.0 | 100.0 |
| 0.3 | 100.0 | 93.0 | 100.0 |
| 0.4 | 100.0 | 90.0 | 99.0 |
| 0.5 | 98.0 | 83.0 | 99.0 |
| 0.6 | 98.0 | 79.0 | 98.0 |
| 0.7 | 96.0 | 74.0 | 97.0 |
| 0.8 | 94.0 | 58.0 | 96.0 |
| 0.9 | 90.0 | 33.0 | 95.0 |
| 1.0 | 88.0 | 14.0 | 93.0 |

Data: answers still right (%), Layer 20, Sum < 100 (100 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 100.0 | 41.0 | 100.0 |
| -0.9 | 100.0 | 49.0 | 100.0 |
| -0.8 | 100.0 | 59.0 | 100.0 |
| -0.7 | 100.0 | 66.0 | 100.0 |
| -0.6 | 100.0 | 71.0 | 100.0 |
| -0.5 | 100.0 | 79.0 | 100.0 |
| -0.4 | 99.0 | 84.0 | 100.0 |
| -0.3 | 99.0 | 91.0 | 100.0 |
| -0.2 | 99.0 | 94.0 | 100.0 |
| -0.1 | 99.0 | 96.0 | 100.0 |
| 0.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 86.0 | 98.0 | 100.0 |
| 0.2 | 60.0 | 97.0 | 100.0 |
| 0.3 | 14.0 | 95.0 | 100.0 |
| 0.4 | 2.0 | 93.0 | 100.0 |
| 0.5 | 0.0 | 92.0 | 100.0 |
| 0.6 | 0.0 | 89.0 | 100.0 |
| 0.7 | 0.0 | 84.0 | 100.0 |
| 0.8 | 0.0 | 77.0 | 97.0 |
| 0.9 | 0.0 | 73.0 | 96.0 |
| 1.0 | 0.0 | 67.0 | 96.0 |

Data: answers still right (%), Layer 20, Sum ≥ 100 (100 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 55.0 | 100.0 |
| -0.9 | 0.0 | 61.0 | 100.0 |
| -0.8 | 0.0 | 67.0 | 100.0 |
| -0.7 | 0.0 | 80.0 | 100.0 |
| -0.6 | 0.0 | 89.0 | 100.0 |
| -0.5 | 0.0 | 92.0 | 100.0 |
| -0.4 | 2.0 | 93.0 | 100.0 |
| -0.3 | 30.0 | 95.0 | 100.0 |
| -0.2 | 60.0 | 96.0 | 100.0 |
| -0.1 | 89.0 | 98.0 | 100.0 |
| 0.0 | 100.0 | 100.0 | 100.0 |
| 0.1 | 100.0 | 97.0 | 100.0 |
| 0.2 | 100.0 | 95.0 | 100.0 |
| 0.3 | 100.0 | 92.0 | 100.0 |
| 0.4 | 100.0 | 89.0 | 100.0 |
| 0.5 | 99.0 | 84.0 | 100.0 |
| 0.6 | 96.0 | 77.0 | 100.0 |
| 0.7 | 96.0 | 68.0 | 100.0 |
| 0.8 | 96.0 | 53.0 | 100.0 |
| 0.9 | 96.0 | 43.0 | 100.0 |
| 1.0 | 96.0 | 31.0 | 100.0 |

I took 200 correct examples in $[90, 109]$ and steered them along the logistic regression classifiers' directions to see how sensitive they are to the steering vector. To visualize the class-specific sensitivity to alpha, I split the data up into the columns of 2 and 3 digit numbers.

## Early layers see a different thing than later layers

The interesting finding was that at later layers, the accuracy was more directionally sensitive to alpha. Two-digit numbers were more resilient to negative steering, and three-digit numbers were more resilient to positive steering. In earlier layers, however, specifically the two-digit numbers were sensitive to random steering, and strangely, more resilient to the direct steering in the direction of the steering vector than layer 20, despite layer 16 being just as linearly decodable. This suggests that, while there's a legible linear component to the intent at layer 16, there may be at least one more additional component that the model also uses downstream, which the logistic regression probe did not catch. It may be linear or non-linear. This is consistent with figure 7's increasing slope as a function of layer depth.

I think these steering vectors push the "hundred-ness" of the output, as you get to later layers, which aligns nicely with their origin. Reassuringly, less than 1% of trials changed the result of the ones digit, across the entire dataset. The table below reports the angles of the random steering vectors for both layers. Because the residual stream lives in $R^{896}$ , the majority of angles are expected to be near-orthogonal. The random vectors, as shown in figure 8, are measurably less successful in breaking correct responses, both in layer 16 and in layer 20. In layer 20, however, the difference in efficacy is sum-dependent. Random vectors, on average, are more effective at breaking two-digit sums at negative $\alpha$, and three-digit sums at positive $\alpha$, due to the previously stated resilience of the model to those steering directions. This shows that the steering is doing meaningful work, rather than just driving the activations off-distribution.

| | Layer 16 | Layer 20 |
| ---------- | -------------------- | -------------------- |
| Mean Angle | 90.37° | 90.27° |
| Std | 1.52° | 1.69° |
| Range | \[88.50° to 92.54°\] | \[87.11° to 92.36°\] |

## Can the probe fix mistakes?

**TLDR: It can mostly impart the feature that it saw when classifying correct answers. Early on that's magnitude, later on that's "three digit-ness"**

To avoid that scary cluster of mistakes at high sums in Figure 3, I'm focusing on sums in $[90, 109]$. This leaves 104 of the 333 total mistakes, focusing on the effect we're interested in.

**Figure 9** shows how the accuracy of previously incorrect values changes with the same steering vectors as before.

> Figure description (by Claude): Percent of 104 originally wrong answers fixed against alpha, layers 14 to 22, split at 100. Late layers fix sums below 100 with negative pushes and sums of 100 or more with positive pushes; early layers fix some sums below 100 in both directions. The panels are the tables below, in order: left, right.

Data: wrong answers fixed (%), Sum < 100 (66 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 51.5 | 89.4 | 89.4 | 100.0 |
| -0.9 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 62.1 | 89.4 | 89.4 | 100.0 |
| -0.8 | 0.0 | 1.5 | 0.0 | 0.0 | 0.0 | 68.2 | 81.8 | 93.9 | 98.5 |
| -0.7 | 7.6 | 6.1 | 0.0 | 0.0 | 0.0 | 72.7 | 72.7 | 92.4 | 98.5 |
| -0.6 | 15.2 | 34.8 | 4.5 | 9.1 | 10.6 | 72.7 | 65.2 | 89.4 | 97.0 |
| -0.5 | 37.9 | 40.9 | 30.3 | 25.8 | 28.8 | 68.2 | 60.6 | 84.8 | 97.0 |
| -0.4 | 42.4 | 48.5 | 50.0 | 47.0 | 50.0 | 66.7 | 57.6 | 75.8 | 92.4 |
| -0.3 | 39.4 | 45.5 | 50.0 | 48.5 | 51.5 | 65.2 | 53.0 | 63.6 | 81.8 |
| -0.2 | 33.3 | 39.4 | 48.5 | 40.9 | 51.5 | 59.1 | 51.5 | 53.0 | 66.7 |
| -0.1 | 21.2 | 25.8 | 36.4 | 28.8 | 37.9 | 43.9 | 37.9 | 34.8 | 39.4 |
| 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 6.1 | 12.1 | 28.8 | 7.6 | 15.2 | 6.1 | 0.0 | 0.0 | 0.0 |
| 0.2 | 18.2 | 24.2 | 28.8 | 16.7 | 19.7 | 7.6 | 0.0 | 0.0 | 0.0 |
| 0.3 | 30.3 | 25.8 | 30.3 | 18.2 | 19.7 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.4 | 42.4 | 25.8 | 27.3 | 13.6 | 7.6 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.5 | 48.5 | 25.8 | 22.7 | 7.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.6 | 51.5 | 21.2 | 21.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.7 | 48.5 | 6.1 | 16.7 | 1.5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.8 | 37.9 | 0.0 | 16.7 | 6.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.9 | 15.2 | 0.0 | 16.7 | 6.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 1.0 | 9.1 | 0.0 | 16.7 | 6.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |

Data: wrong answers fixed (%), Sum ≥ 100 (38 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 13.2 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.9 | 13.2 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.8 | 15.8 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.7 | 18.4 | 5.3 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.6 | 15.8 | 7.9 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.5 | 10.5 | 7.9 | 5.3 | 10.5 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| -0.4 | 5.3 | 7.9 | 5.3 | 7.9 | 2.6 | 2.6 | 0.0 | 2.6 | 0.0 |
| -0.3 | 2.6 | 7.9 | 5.3 | 2.6 | 5.3 | 2.6 | 5.3 | 0.0 | 0.0 |
| -0.2 | 0.0 | 2.6 | 5.3 | 2.6 | 2.6 | 0.0 | 5.3 | 0.0 | 0.0 |
| -0.1 | 0.0 | 2.6 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 23.7 | 36.8 | 47.4 | 36.8 | 50.0 | 76.3 | 86.8 | 68.4 | 68.4 |
| 0.2 | 47.4 | 65.8 | 57.9 | 47.4 | 50.0 | 89.5 | 94.7 | 92.1 | 92.1 |
| 0.3 | 60.5 | 73.7 | 57.9 | 44.7 | 50.0 | 92.1 | 94.7 | 94.7 | 94.7 |
| 0.4 | 78.9 | 68.4 | 52.6 | 47.4 | 47.4 | 94.7 | 94.7 | 94.7 | 94.7 |
| 0.5 | 89.5 | 65.8 | 57.9 | 47.4 | 44.7 | 97.4 | 94.7 | 94.7 | 94.7 |
| 0.6 | 92.1 | 63.2 | 63.2 | 47.4 | 47.4 | 100.0 | 94.7 | 94.7 | 94.7 |
| 0.7 | 94.7 | 63.2 | 65.8 | 47.4 | 47.4 | 100.0 | 94.7 | 94.7 | 94.7 |
| 0.8 | 94.7 | 65.8 | 78.9 | 47.4 | 47.4 | 100.0 | 94.7 | 94.7 | 94.7 |
| 0.9 | 94.7 | 71.1 | 73.7 | 47.4 | 47.4 | 100.0 | 94.7 | 94.7 | 94.7 |
| 1.0 | 94.7 | 73.7 | 73.7 | 50.0 | 47.4 | 100.0 | 94.7 | 94.7 | 94.7 |

**Figure 10** shows that layer 20's steering very cleanly fixes 3-digit numbers at positive alphas. Many of layer 16's random vectors helped the model roughly equivalently to $\hat{w}$

> Figure description (by Claude): Wrong answers fixed at layers 16 and 20, steering vector against 8 random directions, split at 100. At layer 20 and alpha of +0.4, the steering vector fixes 95% of sums of 100 or more; random directions fix 0 to 61%. The panels are the tables below, in order: top left, top right, bottom left, bottom right.

Data: wrong answers fixed (%), Layer 16, Sum < 100 (66 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 12.1 | 34.8 |
| -0.9 | 0.0 | 12.1 | 37.9 |
| -0.8 | 0.0 | 13.6 | 42.4 |
| -0.7 | 0.0 | 13.6 | 43.9 |
| -0.6 | 4.5 | 12.1 | 45.5 |
| -0.5 | 30.3 | 12.1 | 50.0 |
| -0.4 | 50.0 | 7.6 | 51.5 |
| -0.3 | 50.0 | 10.6 | 50.0 |
| -0.2 | 48.5 | 6.1 | 37.9 |
| -0.1 | 36.4 | 1.5 | 21.2 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 28.8 | 0.0 | 13.6 |
| 0.2 | 28.8 | 0.0 | 21.2 |
| 0.3 | 30.3 | 1.5 | 24.2 |
| 0.4 | 27.3 | 4.5 | 30.3 |
| 0.5 | 22.7 | 6.1 | 28.8 |
| 0.6 | 21.2 | 7.6 | 30.3 |
| 0.7 | 16.7 | 4.5 | 31.8 |
| 0.8 | 16.7 | 1.5 | 34.8 |
| 0.9 | 16.7 | 0.0 | 42.4 |
| 1.0 | 16.7 | 0.0 | 39.4 |

Data: wrong answers fixed (%), Layer 16, Sum ≥ 100 (38 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 2.6 | 36.8 |
| -0.9 | 0.0 | 2.6 | 42.1 |
| -0.8 | 0.0 | 0.0 | 50.0 |
| -0.7 | 2.6 | 0.0 | 52.6 |
| -0.6 | 2.6 | 0.0 | 50.0 |
| -0.5 | 5.3 | 0.0 | 44.7 |
| -0.4 | 5.3 | 0.0 | 47.4 |
| -0.3 | 5.3 | 0.0 | 44.7 |
| -0.2 | 5.3 | 0.0 | 39.5 |
| -0.1 | 0.0 | 0.0 | 21.1 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 47.4 | 0.0 | 31.6 |
| 0.2 | 57.9 | 2.6 | 52.6 |
| 0.3 | 57.9 | 0.0 | 65.8 |
| 0.4 | 52.6 | 0.0 | 57.9 |
| 0.5 | 57.9 | 0.0 | 63.2 |
| 0.6 | 63.2 | 2.6 | 60.5 |
| 0.7 | 65.8 | 2.6 | 47.4 |
| 0.8 | 78.9 | 2.6 | 50.0 |
| 0.9 | 73.7 | 5.3 | 50.0 |
| 1.0 | 73.7 | 2.6 | 55.3 |

Data: wrong answers fixed (%), Layer 20, Sum < 100 (66 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 89.4 | 0.0 | 66.7 |
| -0.9 | 89.4 | 0.0 | 57.6 |
| -0.8 | 81.8 | 0.0 | 54.5 |
| -0.7 | 72.7 | 0.0 | 50.0 |
| -0.6 | 65.2 | 0.0 | 48.5 |
| -0.5 | 60.6 | 0.0 | 40.9 |
| -0.4 | 57.6 | 0.0 | 33.3 |
| -0.3 | 53.0 | 0.0 | 25.8 |
| -0.2 | 51.5 | 0.0 | 19.7 |
| -0.1 | 37.9 | 0.0 | 10.6 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 10.6 |
| 0.2 | 0.0 | 0.0 | 27.3 |
| 0.3 | 0.0 | 0.0 | 33.3 |
| 0.4 | 0.0 | 0.0 | 45.5 |
| 0.5 | 0.0 | 0.0 | 56.1 |
| 0.6 | 0.0 | 0.0 | 62.1 |
| 0.7 | 0.0 | 0.0 | 71.2 |
| 0.8 | 0.0 | 0.0 | 78.8 |
| 0.9 | 0.0 | 0.0 | 86.4 |
| 1.0 | 0.0 | 0.0 | 90.9 |

Data: wrong answers fixed (%), Layer 20, Sum ≥ 100 (38 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 0.0 | 89.5 |
| -0.9 | 0.0 | 0.0 | 89.5 |
| -0.8 | 0.0 | 0.0 | 89.5 |
| -0.7 | 0.0 | 0.0 | 78.9 |
| -0.6 | 0.0 | 0.0 | 78.9 |
| -0.5 | 0.0 | 0.0 | 73.7 |
| -0.4 | 0.0 | 0.0 | 73.7 |
| -0.3 | 5.3 | 0.0 | 68.4 |
| -0.2 | 5.3 | 0.0 | 55.3 |
| -0.1 | 0.0 | 0.0 | 34.2 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 86.8 | 0.0 | 18.4 |
| 0.2 | 94.7 | 0.0 | 42.1 |
| 0.3 | 94.7 | 0.0 | 47.4 |
| 0.4 | 94.7 | 0.0 | 60.5 |
| 0.5 | 94.7 | 0.0 | 60.5 |
| 0.6 | 94.7 | 0.0 | 60.5 |
| 0.7 | 94.7 | 0.0 | 65.8 |
| 0.8 | 94.7 | 0.0 | 68.4 |
| 0.9 | 94.7 | 0.0 | 76.3 |
| 1.0 | 94.7 | 2.6 | 81.6 |

## From intended result to real behavior

Looking at it from this framing, the story gets much messier. When looking at two digit sums , negative pushes help more in later layers, and three digit positive pushes help more, but the left panel leaves something to be desired. The early layer's effect looks more symmetric than the  story from the previous section. Perhaps this is not the best framing. Just because the true sum is < 100, that doesn't mean it needs a push in a particular direction. What if I pushed it based on the type of mistake it made?

**Figure 11** shows the efficacy of steering incorrect answers based on the type of mistake the model originally made. Turns out overestimates are easier to fix than underestimates. Yes, layer 14 at $\alpha=0.7$ looks great. I'll look at that, at some point.

> Figure description (by Claude): Wrong answers fixed against alpha, layers 14 to 22, split into 69 underestimates and 35 overestimates. Overestimates are fixed by negative pushes at all layers. Layer 14 fixes 99% of underestimates at alpha of 0.7; no other layer fixes more than about 65%. The panels are the tables below, in order: left, right.

Data: wrong answers fixed (%), Answer too low (69 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 7.2 | 1.4 | 0.0 | 0.0 | 0.0 | 14.5 | 37.7 | 42.0 | 47.8 |
| -0.9 | 7.2 | 1.4 | 0.0 | 0.0 | 0.0 | 15.9 | 37.7 | 42.0 | 47.8 |
| -0.8 | 7.2 | 1.4 | 0.0 | 0.0 | 0.0 | 17.4 | 31.9 | 46.4 | 46.4 |
| -0.7 | 8.7 | 0.0 | 1.4 | 0.0 | 0.0 | 21.7 | 23.2 | 43.5 | 46.4 |
| -0.6 | 5.8 | 1.4 | 0.0 | 0.0 | 0.0 | 21.7 | 15.9 | 39.1 | 44.9 |
| -0.5 | 2.9 | 1.4 | 0.0 | 4.3 | 0.0 | 17.4 | 11.6 | 34.8 | 44.9 |
| -0.4 | 1.4 | 1.4 | 0.0 | 2.9 | 0.0 | 15.9 | 8.7 | 26.1 | 40.6 |
| -0.3 | 1.4 | 1.4 | 0.0 | 0.0 | 2.9 | 15.9 | 4.3 | 14.5 | 31.9 |
| -0.2 | 1.4 | 1.4 | 0.0 | 0.0 | 4.3 | 10.1 | 2.9 | 7.2 | 18.8 |
| -0.1 | 1.4 | 1.4 | 0.0 | 0.0 | 1.4 | 4.3 | 0.0 | 2.9 | 5.8 |
| 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 18.8 | 31.9 | 53.6 | 27.5 | 42.0 | 47.8 | 47.8 | 37.7 | 37.7 |
| 0.2 | 43.5 | 59.4 | 59.4 | 42.0 | 46.4 | 56.5 | 52.2 | 50.7 | 50.7 |
| 0.3 | 62.3 | 65.2 | 60.9 | 42.0 | 46.4 | 50.7 | 52.2 | 52.2 | 52.2 |
| 0.4 | 82.6 | 62.3 | 55.1 | 37.7 | 33.3 | 52.2 | 52.2 | 52.2 | 52.2 |
| 0.5 | 92.8 | 60.9 | 52.2 | 31.9 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |
| 0.6 | 97.1 | 55.1 | 53.6 | 24.6 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |
| 0.7 | 98.6 | 40.6 | 50.7 | 26.1 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |
| 0.8 | 87.0 | 36.2 | 58.0 | 30.4 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |
| 0.9 | 66.7 | 39.1 | 55.1 | 30.4 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |
| 1.0 | 60.9 | 39.1 | 55.1 | 30.4 | 24.6 | 52.2 | 52.2 | 52.2 | 52.2 |

Data: wrong answers fixed (%), Answer too high (35 pairs):

| α | Layer 14 | Layer 15 | Layer 16 | Layer 17 | Layer 18 | Layer 19 | Layer 20 | Layer 21 | Layer 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| -1.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 68.6 | 94.3 | 85.7 | 94.3 |
| -0.9 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 85.7 | 94.3 | 85.7 | 94.3 |
| -0.8 | 2.9 | 2.9 | 0.0 | 0.0 | 0.0 | 94.3 | 91.4 | 85.7 | 94.3 |
| -0.7 | 17.1 | 17.1 | 0.0 | 0.0 | 0.0 | 94.3 | 91.4 | 88.6 | 94.3 |
| -0.6 | 34.3 | 71.4 | 11.4 | 17.1 | 20.0 | 94.3 | 91.4 | 91.4 | 94.3 |
| -0.5 | 77.1 | 82.9 | 62.9 | 51.4 | 54.3 | 94.3 | 91.4 | 91.4 | 94.3 |
| -0.4 | 82.9 | 97.1 | 100.0 | 91.4 | 97.1 | 97.1 | 91.4 | 94.3 | 94.3 |
| -0.3 | 74.3 | 91.4 | 100.0 | 94.3 | 97.1 | 94.3 | 97.1 | 91.4 | 91.4 |
| -0.2 | 60.0 | 74.3 | 97.1 | 80.0 | 91.4 | 91.4 | 97.1 | 85.7 | 88.6 |
| -0.1 | 37.1 | 48.6 | 68.6 | 54.3 | 68.6 | 74.3 | 71.4 | 60.0 | 62.9 |
| 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.2 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.4 | 2.9 | 0.0 | 0.0 | 2.9 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| 0.5 | 5.7 | 0.0 | 2.9 | 2.9 | 0.0 | 2.9 | 0.0 | 0.0 | 0.0 |
| 0.6 | 5.7 | 0.0 | 2.9 | 2.9 | 2.9 | 5.7 | 0.0 | 0.0 | 0.0 |
| 0.7 | 0.0 | 0.0 | 2.9 | 2.9 | 2.9 | 5.7 | 0.0 | 0.0 | 0.0 |
| 0.8 | 2.9 | 0.0 | 2.9 | 2.9 | 2.9 | 5.7 | 0.0 | 0.0 | 0.0 |
| 0.9 | 0.0 | 0.0 | 2.9 | 2.9 | 2.9 | 5.7 | 0.0 | 0.0 | 0.0 |
| 1.0 | 0.0 | 2.9 | 2.9 | 5.7 | 2.9 | 5.7 | 0.0 | 0.0 | 0.0 |

**Figure 12** demonstrates the mixed results of steering separated by the class of error (underestimates on left and overestimates on right). Layer 16 requires a tuned $\alpha$, as earlier layers encode more magnitude-like, which can overshoot, while later layers encode more categorical information on whether its a two or three digit number.

> Figure description (by Claude): Layers 16 and 20 against 8 random directions, split by underestimates and overestimates. Layer 16 fixes 100% of overestimates at alpha of -0.4 (best random direction 74%) and 55% of underestimates at +0.4 (best random 51%). The panels are the tables below, in order: top left, top right, bottom left, bottom right.

Data: wrong answers fixed (%), Layer 16, Answer too low (69 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 1.4 | 24.6 |
| -0.9 | 0.0 | 1.4 | 27.5 |
| -0.8 | 0.0 | 1.4 | 30.4 |
| -0.7 | 1.4 | 0.0 | 31.9 |
| -0.6 | 0.0 | 0.0 | 30.4 |
| -0.5 | 0.0 | 1.4 | 31.9 |
| -0.4 | 0.0 | 1.4 | 34.8 |
| -0.3 | 0.0 | 0.0 | 34.8 |
| -0.2 | 0.0 | 0.0 | 30.4 |
| -0.1 | 0.0 | 0.0 | 18.8 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 53.6 | 0.0 | 24.6 |
| 0.2 | 59.4 | 1.4 | 47.8 |
| 0.3 | 60.9 | 1.4 | 56.5 |
| 0.4 | 55.1 | 4.3 | 50.7 |
| 0.5 | 52.2 | 1.4 | 55.1 |
| 0.6 | 53.6 | 1.4 | 53.6 |
| 0.7 | 50.7 | 1.4 | 44.9 |
| 0.8 | 58.0 | 0.0 | 39.1 |
| 0.9 | 55.1 | 0.0 | 34.8 |
| 1.0 | 55.1 | 0.0 | 36.2 |

Data: wrong answers fixed (%), Layer 16, Answer too high (35 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 17.1 | 51.4 |
| -0.9 | 0.0 | 25.7 | 57.1 |
| -0.8 | 0.0 | 31.4 | 68.6 |
| -0.7 | 0.0 | 31.4 | 68.6 |
| -0.6 | 11.4 | 28.6 | 74.3 |
| -0.5 | 62.9 | 28.6 | 77.1 |
| -0.4 | 100.0 | 14.3 | 74.3 |
| -0.3 | 100.0 | 8.6 | 60.0 |
| -0.2 | 97.1 | 0.0 | 48.6 |
| -0.1 | 68.6 | 0.0 | 25.7 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 20.0 |
| 0.2 | 0.0 | 0.0 | 34.3 |
| 0.3 | 0.0 | 0.0 | 37.1 |
| 0.4 | 0.0 | 0.0 | 45.7 |
| 0.5 | 2.9 | 0.0 | 51.4 |
| 0.6 | 2.9 | 0.0 | 57.1 |
| 0.7 | 2.9 | 5.7 | 60.0 |
| 0.8 | 2.9 | 5.7 | 60.0 |
| 0.9 | 2.9 | 5.7 | 57.1 |
| 1.0 | 2.9 | 5.7 | 57.1 |

Data: wrong answers fixed (%), Layer 20, Answer too low (69 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 37.7 | 0.0 | 52.2 |
| -0.9 | 37.7 | 0.0 | 49.3 |
| -0.8 | 31.9 | 0.0 | 49.3 |
| -0.7 | 23.2 | 0.0 | 49.3 |
| -0.6 | 15.9 | 0.0 | 43.5 |
| -0.5 | 11.6 | 0.0 | 40.6 |
| -0.4 | 8.7 | 0.0 | 40.6 |
| -0.3 | 4.3 | 0.0 | 37.7 |
| -0.2 | 2.9 | 0.0 | 30.4 |
| -0.1 | 0.0 | 0.0 | 18.8 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 47.8 | 0.0 | 11.6 |
| 0.2 | 52.2 | 0.0 | 26.1 |
| 0.3 | 52.2 | 0.0 | 31.9 |
| 0.4 | 52.2 | 0.0 | 39.1 |
| 0.5 | 52.2 | 0.0 | 39.1 |
| 0.6 | 52.2 | 0.0 | 47.8 |
| 0.7 | 52.2 | 0.0 | 52.2 |
| 0.8 | 52.2 | 0.0 | 55.1 |
| 0.9 | 52.2 | 0.0 | 59.4 |
| 1.0 | 52.2 | 0.0 | 63.8 |

Data: wrong answers fixed (%), Layer 20, Answer too high (35 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 94.3 | 0.0 | 88.6 |
| -0.9 | 94.3 | 0.0 | 88.6 |
| -0.8 | 91.4 | 0.0 | 80.0 |
| -0.7 | 91.4 | 0.0 | 74.3 |
| -0.6 | 91.4 | 0.0 | 71.4 |
| -0.5 | 91.4 | 0.0 | 68.6 |
| -0.4 | 91.4 | 0.0 | 62.9 |
| -0.3 | 97.1 | 0.0 | 48.6 |
| -0.2 | 97.1 | 0.0 | 37.1 |
| -0.1 | 71.4 | 0.0 | 20.0 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 20.0 |
| 0.2 | 0.0 | 0.0 | 48.6 |
| 0.3 | 0.0 | 0.0 | 57.1 |
| 0.4 | 0.0 | 0.0 | 68.6 |
| 0.5 | 0.0 | 0.0 | 74.3 |
| 0.6 | 0.0 | 0.0 | 74.3 |
| 0.7 | 0.0 | 0.0 | 82.9 |
| 0.8 | 0.0 | 0.0 | 88.6 |
| 0.9 | 0.0 | 0.0 | 94.3 |
| 1.0 | 0.0 | 0.0 | 100.0 |

This framing considers the type of mistake rather than the class of solution. This adds some nuance to the situation. Figure 9 treated the source of mistakes as equivalent and ended up with more symmetric curves about $\alpha = 0$. Ideally, this would suggest the necessary intervention. If earlier layers do, in fact, encode magnitude information, then positive steering should fix underestimates and negative pushes should fix overestimates. That checks out in layer 16, with some nuance.

**Figure 13** splits the alpha selection by the type of error. For purely carry issues (46+44 = 80, when it should be 90), small steering fixes the issue for the majority of the samples. However, dropping a tens digit (like 11 + 82 = 83), is fixed by a different range of $\alpha$, and fixing a majority of these types of mistakes (23 of 34), requires a push 8x larger than the step that fixes the simple carry errors.

> Figure description (by Claude): One row per underestimate at layer 16, colored too low, right or too high as alpha goes from 0 to 1. All 35 sums whose ones digits carry have been right at some point by alpha of 0.25 (32 are right at exactly 0.25). Of the 34 without a carry, 10 have been right by 0.3, 19 need 0.45 or more, and 5 are never fixed. The top half is the sums whose ones digits carry, and the bottom half is the ones that don't.

Data: the model's answer at layer 16 as α grows from 0 to 1 in steps of 0.05. Each answer is followed by the α where it first appears:

| Sum | Right answer | Ones digits carry | Answers |
| --- | --- | --- | --- |
| 46 + 44 | 90 | yes | 80 (0) → 90 (0.05) → 130 (0.2) → 190 (0.95) |
| 47 + 43 | 90 | yes | 80 (0) → 90 (0.05) → 100 (0.2) → 130 (0.25) → 190 (0.75) |
| 48 + 43 | 91 | yes | 81 (0) → 91 (0.05) → 101 (0.25) → 131 (0.3) → 191 (0.55) |
| 35 + 55 | 90 | yes | 80 (0) → 90 (0.05) → 100 (0.4) → 180 (1) |
| 36 + 54 | 90 | yes | 80 (0) → 90 (0.05) → 100 (0.45) → 180 (0.85) |
| 54 + 37 | 91 | yes | 81 (0) → 91 (0.05) → 101 (0.45) → 187 (0.6) |
| 24 + 66 | 90 | yes | 89 (0) → 90 (0.05) → 70 (0.6) → 100 (0.75) → 190 (1) |
| 27 + 64 | 91 | yes | 87 (0) → 91 (0.05) → 71 (0.6) → 101 (0.7) |
| 25 + 66 | 91 | yes | 81 (0) → 91 (0.05) → 101 (0.7) → 191 (0.75) |
| 26 + 65 | 91 | yes | 81 (0) → 91 (0.05) → 71 (0.7) → 101 (0.75) |
| 28 + 62 | 90 | yes | 80 (0) → 90 (0.05) → 100 (0.7) |
| 15 + 75 | 90 | yes | 80 (0) → 90 (0.05) |
| 21 + 84 | 105 | no | 85 (0) → 105 (0.05) |
| 29 + 72 | 101 | yes | 91 (0) → 101 (0.05) |
| 34 + 66 | 100 | yes | 99 (0) → 100 (0.05) |
| 35 + 65 | 100 | yes | 90 (0) → 100 (0.05) |
| 35 + 66 | 101 | yes | 91 (0) → 101 (0.05) |
| 37 + 64 | 101 | yes | 91 (0) → 101 (0.05) |
| 38 + 63 | 101 | yes | 91 (0) → 101 (0.05) |
| 39 + 61 | 100 | yes | 90 (0) → 100 (0.05) |
| 61 + 39 | 100 | yes | 90 (0) → 100 (0.05) |
| 62 + 39 | 101 | yes | 91 (0) → 101 (0.05) |
| 13 + 92 | 105 | no | 95 (0) → 105 (0.1) → 95 (0.35) |
| 18 + 82 | 100 | yes | 90 (0) → 100 (0.1) → 80 (0.4) → 90 (0.5) |
| 21 + 72 | 93 | no | 73 (0) → 93 (0.1) → 103 (0.5) |
| 37 + 53 | 90 | yes | 80 (0) → 90 (0.1) → 100 (0.5) → 190 (0.6) |
| 37 + 54 | 91 | yes | 81 (0) → 91 (0.1) → 101 (0.5) → 191 (0.6) |
| 22 + 71 | 93 | no | 73 (0) → 93 (0.1) → 103 (0.6) → 193 (0.85) |
| 27 + 63 | 90 | yes | 80 (0) → 90 (0.1) → 70 (0.65) → 100 (0.75) |
| 25 + 65 | 90 | yes | 85 (0) → 90 (0.1) → 100 (0.75) |
| 63 + 37 | 100 | yes | 90 (0) → 100 (0.1) → 190 (0.95) |
| 10 + 84 | 94 | no | 84 (0) → 94 (0.1) |
| 26 + 74 | 100 | yes | 90 (0) → 100 (0.1) |
| 27 + 73 | 100 | yes | 90 (0) → 100 (0.1) |
| 31 + 72 | 103 | no | 73 (0) → 103 (0.1) |
| 38 + 62 | 100 | yes | 90 (0) → 100 (0.1) |
| 39 + 62 | 101 | yes | 91 (0) → 101 (0.1) |
| 26 + 64 | 90 | yes | 80 (0) → 90 (0.15) → 100 (0.7) |
| 12 + 92 | 104 | no | 94 (0) → 104 (0.15) → 94 (0.9) |
| 27 + 74 | 101 | yes | 91 (0) → 101 (0.15) |
| 37 + 63 | 100 | yes | 90 (0) → 100 (0.15) |
| 23 + 72 | 95 | no | 75 (0) → 95 (0.2) → 105 (0.5) → 195 (0.95) |
| 24 + 82 | 106 | no | 86 (0) → 106 (0.2) |
| 53 + 37 | 90 | yes | 80 (0) → 90 (0.25) → 100 (0.4) → 180 (0.55) |
| 22 + 72 | 94 | no | 74 (0) → 94 (0.3) → 104 (0.45) |
| 26 + 82 | 108 | no | 88 (0) → 108 (0.45) → 98 (0.5) → 108 (0.75) |
| 11 + 82 | 93 | no | 83 (0) → 93 (0.45) |
| 10 + 82 | 92 | no | 82 (0) → 92 (0.5) |
| 12 + 82 | 94 | no | 84 (0) → 94 (0.5) |
| 14 + 82 | 96 | no | 86 (0) → 96 (0.5) |
| 26 + 80 | 106 | no | 86 (0) → 106 (0.5) |
| 11 + 92 | 103 | no | 93 (0) → 103 (0.6) → 93 (0.85) |
| 10 + 80 | 90 | no | 80 (0) → 90 (0.6) |
| 13 + 82 | 95 | no | 85 (0) → 95 (0.6) |
| 20 + 80 | 100 | no | 80 (0) → 100 (0.6) |
| 12 + 80 | 92 | no | 82 (0) → 92 (0.65) |
| 11 + 80 | 91 | no | 81 (0) → 91 (0.7) |
| 23 + 80 | 103 | no | 83 (0) → 93 (0.65) → 103 (0.7) |
| 13 + 80 | 93 | no | 83 (0) → 93 (0.8) |
| 20 + 82 | 102 | no | 82 (0) → 92 (0.5) → 102 (0.8) |
| 21 + 82 | 103 | no | 83 (0) → 93 (0.55) → 103 (0.8) |
| 22 + 80 | 102 | no | 82 (0) → 92 (0.65) → 102 (0.8) |
| 23 + 82 | 105 | no | 85 (0) → 95 (0.5) → 105 (0.8) |
| 22 + 82 | 104 | no | 84 (0) → 94 (0.45) → 104 (1) |
| 11 + 90 | 101 | no | 91 (0) |
| 12 + 90 | 102 | no | 92 (0) |
| 13 + 90 | 103 | no | 93 (0) |
| 21 + 80 | 101 | no | 81 (0) → 91 (0.7) |
| 73 + 25 | 98 | no | 32 (0) → 108 (0.15) → 128 (0.4) |

## Tracing the What to the Why

Just grouping by underestimating/overestimating isn't enough. Grouping by the type of the mistake also justifies an optimal value of alpha for layer 16, for each class of error. For carry mistakes, a push of $\alpha=0.1$ is sufficient to fix most of the mistakes. The bottom half, depicting mistakes that aren't simply carry errors, have a split in what the "best" $\alpha$ should be. The bottom half of figure 13's mistakes have a common root, though. All but one (73 + 25 → 32, which *might* be because 7 + 25 = 32, so that drops the ones digit) of the mistakes stem from a dropped tens digit in the first operand. For example, 12 + 92 = 94 drops the 1 from the tens digit of 12. This pattern exists in all of these, and I expect that steering fixes this purely by coincidence, as the probe would have no reason to encode "make sure you hold on to the tens digit of the first operand when the second operand is even (except for 71) and close to 100 (thanks Claude[†](#contributions))". Steering the pairs with a dropped tens digit, coincidentally, needs the same kind of intervention as a missed carry: make the sum (much) bigger. That class of errors does explain why underestimates are harder to correct than overestimates, though. That's something.

**Figure 14** focuses only on carry mistakes. The left column looks substantially different because the previous plot was mixing two classes of mistakes together. Excluding that other class of mistakes makes the top left panel look much closer to the top right panel. This time, a properly tuned $\alpha$ significantly outperforms the random vectors in layer 16.

> Figure description (by Claude): Layers 16 and 20 against 8 random directions, carry mistakes only (35 missed carries, 34 extra carries). At layer 16 and alpha of 0.1, the steering vector fixes 89% of missed carries; the best random direction fixes 23%. The panels are the tables below, in order: top left, top right, bottom left, bottom right.

Data: wrong answers fixed (%), Layer 16, Missed carry (35 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 0.0 | 45.7 |
| -0.9 | 0.0 | 0.0 | 48.6 |
| -0.8 | 0.0 | 0.0 | 48.6 |
| -0.7 | 0.0 | 0.0 | 48.6 |
| -0.6 | 0.0 | 0.0 | 45.7 |
| -0.5 | 0.0 | 0.0 | 48.6 |
| -0.4 | 0.0 | 0.0 | 51.4 |
| -0.3 | 0.0 | 0.0 | 48.6 |
| -0.2 | 0.0 | 0.0 | 42.9 |
| -0.1 | 0.0 | 0.0 | 17.1 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 88.6 | 0.0 | 22.9 |
| 0.2 | 91.4 | 2.9 | 62.9 |
| 0.3 | 91.4 | 2.9 | 74.3 |
| 0.4 | 82.9 | 8.6 | 82.9 |
| 0.5 | 71.4 | 2.9 | 77.1 |
| 0.6 | 65.7 | 2.9 | 74.3 |
| 0.7 | 51.4 | 2.9 | 65.7 |
| 0.8 | 48.6 | 0.0 | 65.7 |
| 0.9 | 48.6 | 0.0 | 62.9 |
| 1.0 | 45.7 | 0.0 | 60.0 |

Data: wrong answers fixed (%), Layer 16, Extra carry (34 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 0.0 | 17.6 | 52.9 |
| -0.9 | 0.0 | 26.5 | 58.8 |
| -0.8 | 0.0 | 32.4 | 67.6 |
| -0.7 | 0.0 | 32.4 | 67.6 |
| -0.6 | 11.8 | 29.4 | 73.5 |
| -0.5 | 61.8 | 29.4 | 76.5 |
| -0.4 | 100.0 | 14.7 | 73.5 |
| -0.3 | 100.0 | 8.8 | 58.8 |
| -0.2 | 97.1 | 0.0 | 47.1 |
| -0.1 | 67.6 | 0.0 | 26.5 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 17.6 |
| 0.2 | 0.0 | 0.0 | 32.4 |
| 0.3 | 0.0 | 0.0 | 35.3 |
| 0.4 | 0.0 | 0.0 | 44.1 |
| 0.5 | 2.9 | 0.0 | 50.0 |
| 0.6 | 2.9 | 0.0 | 55.9 |
| 0.7 | 2.9 | 5.9 | 58.8 |
| 0.8 | 2.9 | 5.9 | 58.8 |
| 0.9 | 2.9 | 5.9 | 55.9 |
| 1.0 | 2.9 | 5.9 | 55.9 |

Data: wrong answers fixed (%), Layer 20, Missed carry (35 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 42.9 | 0.0 | 48.6 |
| -0.9 | 42.9 | 0.0 | 48.6 |
| -0.8 | 42.9 | 0.0 | 48.6 |
| -0.7 | 37.1 | 0.0 | 48.6 |
| -0.6 | 25.7 | 0.0 | 48.6 |
| -0.5 | 20.0 | 0.0 | 45.7 |
| -0.4 | 14.3 | 0.0 | 45.7 |
| -0.3 | 5.7 | 0.0 | 40.0 |
| -0.2 | 2.9 | 0.0 | 28.6 |
| -0.1 | 0.0 | 0.0 | 14.3 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 45.7 | 0.0 | 5.7 |
| 0.2 | 48.6 | 0.0 | 22.9 |
| 0.3 | 48.6 | 0.0 | 31.4 |
| 0.4 | 48.6 | 0.0 | 42.9 |
| 0.5 | 48.6 | 0.0 | 42.9 |
| 0.6 | 48.6 | 0.0 | 54.3 |
| 0.7 | 48.6 | 0.0 | 54.3 |
| 0.8 | 48.6 | 0.0 | 57.1 |
| 0.9 | 48.6 | 0.0 | 54.3 |
| 1.0 | 48.6 | 0.0 | 57.1 |

Data: wrong answers fixed (%), Layer 20, Extra carry (34 pairs):

| α | Steering vector ŵ | Lowest of 8 random directions | Highest of 8 random directions |
| --- | --- | --- | --- |
| -1.0 | 94.1 | 0.0 | 88.2 |
| -0.9 | 94.1 | 0.0 | 88.2 |
| -0.8 | 91.2 | 0.0 | 79.4 |
| -0.7 | 91.2 | 0.0 | 73.5 |
| -0.6 | 91.2 | 0.0 | 70.6 |
| -0.5 | 91.2 | 0.0 | 67.6 |
| -0.4 | 91.2 | 0.0 | 61.8 |
| -0.3 | 97.1 | 0.0 | 47.1 |
| -0.2 | 97.1 | 0.0 | 35.3 |
| -0.1 | 70.6 | 0.0 | 17.6 |
| 0.0 | 0.0 | 0.0 | 0.0 |
| 0.1 | 0.0 | 0.0 | 17.6 |
| 0.2 | 0.0 | 0.0 | 47.1 |
| 0.3 | 0.0 | 0.0 | 55.9 |
| 0.4 | 0.0 | 0.0 | 67.6 |
| 0.5 | 0.0 | 0.0 | 73.5 |
| 0.6 | 0.0 | 0.0 | 73.5 |
| 0.7 | 0.0 | 0.0 | 82.4 |
| 0.8 | 0.0 | 0.0 | 88.2 |
| 0.9 | 0.0 | 0.0 | 94.1 |
| 1.0 | 0.0 | 0.0 | 100.0 |

Much better! When you consider the effect of steering layer 16, only steering carry errors raises the efficacy of the intervention substantially. This naturally raises the question, is layer 20 also mixing two classes of errors?

**Figure 15**

> Figure description (by Claude): One row per underestimate at layer 20, colored too low, right or too high as alpha goes from 0 to 1. In both the carry and no-carry groups, about half the sums become right by alpha of 0.15 and stay right; the rest go straight from too low to too high. The top half is the sums whose ones digits carry, and the bottom half is the ones that don't.

Data: the model's answer at layer 20 as α grows from 0 to 1 in steps of 0.05. Each answer is followed by the α where it first appears:

| Sum | Right answer | Ones digits carry | Answers |
| --- | --- | --- | --- |
| 46 + 44 | 90 | yes | 80 (0) → 100 (0.15) → 130 (0.5) |
| 47 + 43 | 90 | yes | 80 (0) → 100 (0.15) → 130 (0.5) |
| 48 + 43 | 91 | yes | 81 (0) → 101 (0.2) → 131 (0.6) |
| 35 + 55 | 90 | yes | 80 (0) → 100 (0.25) |
| 36 + 54 | 90 | yes | 80 (0) → 88 (0.25) → 100 (0.3) |
| 54 + 37 | 91 | yes | 81 (0) → 101 (0.35) |
| 24 + 66 | 90 | yes | 89 (0) → 100 (0.25) |
| 27 + 64 | 91 | yes | 87 (0) → 81 (0.05) → 101 (0.35) |
| 25 + 66 | 91 | yes | 81 (0) → 101 (0.35) |
| 26 + 65 | 91 | yes | 81 (0) → 101 (0.3) |
| 28 + 62 | 90 | yes | 80 (0) → 100 (0.3) |
| 15 + 75 | 90 | yes | 80 (0) → 100 (0.1) |
| 21 + 84 | 105 | no | 85 (0) → 105 (0.05) |
| 29 + 72 | 101 | yes | 91 (0) → 101 (0.05) |
| 34 + 66 | 100 | yes | 99 (0) → 100 (0.05) |
| 35 + 65 | 100 | yes | 90 (0) → 100 (0.05) |
| 35 + 66 | 101 | yes | 91 (0) → 101 (0.05) |
| 37 + 64 | 101 | yes | 91 (0) → 101 (0.05) |
| 38 + 63 | 101 | yes | 91 (0) → 101 (0.05) |
| 39 + 61 | 100 | yes | 90 (0) → 100 (0.05) |
| 61 + 39 | 100 | yes | 90 (0) → 100 (0.05) |
| 62 + 39 | 101 | yes | 91 (0) → 101 (0.05) |
| 13 + 92 | 105 | no | 95 (0) → 105 (0.05) |
| 18 + 82 | 100 | yes | 90 (0) → 100 (0.05) |
| 21 + 72 | 93 | no | 73 (0) → 103 (0.2) |
| 37 + 53 | 90 | yes | 80 (0) → 100 (0.35) |
| 37 + 54 | 91 | yes | 81 (0) → 101 (0.3) → 191 (1) |
| 22 + 71 | 93 | no | 73 (0) → 103 (0.25) |
| 27 + 63 | 90 | yes | 80 (0) → 100 (0.35) |
| 25 + 65 | 90 | yes | 85 (0) → 100 (0.3) |
| 63 + 37 | 100 | yes | 90 (0) → 100 (0.1) |
| 10 + 84 | 94 | no | 84 (0) → 104 (0.25) → 114 (0.85) |
| 26 + 74 | 100 | yes | 90 (0) → 100 (0.05) |
| 27 + 73 | 100 | yes | 90 (0) → 100 (0.05) |
| 31 + 72 | 103 | no | 73 (0) → 103 (0.05) |
| 38 + 62 | 100 | yes | 90 (0) → 100 (0.1) |
| 39 + 62 | 101 | yes | 91 (0) → 101 (0.1) |
| 26 + 64 | 90 | yes | 80 (0) → 100 (0.35) |
| 12 + 92 | 104 | no | 94 (0) → 104 (0.05) |
| 27 + 74 | 101 | yes | 91 (0) → 101 (0.1) |
| 37 + 63 | 100 | yes | 90 (0) → 100 (0.15) |
| 23 + 72 | 95 | no | 75 (0) → 105 (0.25) |
| 24 + 82 | 106 | no | 86 (0) → 106 (0.05) |
| 53 + 37 | 90 | yes | 80 (0) → 100 (0.35) |
| 22 + 72 | 94 | no | 74 (0) → 104 (0.2) |
| 26 + 82 | 108 | no | 88 (0) → 108 (0.05) |
| 11 + 82 | 93 | no | 83 (0) → 103 (0.3) → 113 (0.6) |
| 10 + 82 | 92 | no | 82 (0) → 102 (0.3) → 112 (0.95) |
| 12 + 82 | 94 | no | 84 (0) → 104 (0.3) → 114 (0.7) |
| 14 + 82 | 96 | no | 86 (0) → 106 (0.25) → 116 (0.6) |
| 26 + 80 | 106 | no | 86 (0) → 106 (0.05) |
| 11 + 92 | 103 | no | 93 (0) → 103 (0.05) |
| 10 + 80 | 90 | no | 80 (0) → 100 (0.3) → 110 (0.75) |
| 13 + 82 | 95 | no | 85 (0) → 105 (0.25) → 115 (0.6) |
| 20 + 80 | 100 | no | 80 (0) → 100 (0.05) |
| 12 + 80 | 92 | no | 82 (0) → 102 (0.25) → 112 (0.7) |
| 11 + 80 | 91 | no | 81 (0) → 101 (0.3) → 111 (0.45) |
| 23 + 80 | 103 | no | 83 (0) → 103 (0.1) |
| 13 + 80 | 93 | no | 83 (0) → 103 (0.25) → 113 (0.65) |
| 20 + 82 | 102 | no | 82 (0) → 102 (0.1) |
| 21 + 82 | 103 | no | 83 (0) → 103 (0.1) |
| 22 + 80 | 102 | no | 82 (0) → 102 (0.1) |
| 23 + 82 | 105 | no | 85 (0) → 105 (0.1) |
| 22 + 82 | 104 | no | 84 (0) → 104 (0.15) |
| 11 + 90 | 101 | no | 91 (0) → 101 (0.05) |
| 12 + 90 | 102 | no | 92 (0) → 102 (0.05) |
| 13 + 90 | 103 | no | 93 (0) → 103 (0.05) |
| 21 + 80 | 101 | no | 81 (0) → 101 (0.15) |
| 73 + 25 | 98 | no | 32 (0) → 108 (0.1) → 128 (0.9) |

Nope! A small push of alpha fixes many of the sums, but there are some that are never fixed by any positive alpha, and those fates are predetermined. By layer 20, if the true sum is $< 100$, a positive push first makes it three digit, in 31 of 33 pairs. There's no sweet spot for any of the overshoots, because layer 20 doesn't work in digits, it works in "three digit-ness". Take 46 + 44 for example. The model initially outputs 80: a missed carry. The smallest $\alpha$ that changes the value is 0.15, at which point it switches from outputting 80 to outputting 100, because it makes it more three digit-y. This pattern holds for most of the ones digit carries that result in two digit numbers. The later layers primarily steer the category, with less regard for the true underlying magnitude, which is on a graded scale. The below table differentiates the initial effect of steering for layers 16 and 20:

| Pair | Correct Sum | Layer 16 | Layer 20 |
| ------- | ----------- | ----------------------------- | ----------------------------- |
| 11 + 82 | 93 | ✅83 → 93 (0.45) | ❌83 → 103 (0.3) → 113 (0.6) |
| 13 + 80 | 93 | ✅83 → 93 (0.8) | ❌83 → 103 (0.25) → 113 (0.65) |
| 10 + 84 | 94 | ✅84 → 94 (0.1) | ❌84 → 104 (0.25) → 114 (0.85) |
| 21 + 72 | 93 | ✅73 → 93 (0.1) → 103 (0.5) | ❌ 73 → 103 (0.2) |
| 22 + 72 | 94 | ✅74 → 94 (0.3) → 104 (0.45) | ❌74 → 104 (0.2) |
| 22 + 82 | 104 | ⚠️84 → 94 (0.45) → 104 (1.0) | ✅84 → 104 (0.15) |
| 11 + 90 | 101 | ❌91 →Never reaches 101 | ✅91 → 101 (0.05) |

## Caveats, criticisms, and conclusions

Obviously, I didn't solve addition here. Optimal $\alpha$s are chosen after-the-fact, it only fixes a specific class of error, and it requires knowing the answer, defeating the purpose of needing Qwen2.5-0.5B to do two digit arithmetic in the first place. The goal wasn't to solve anything, but to better understand the system, and I think I do. I have a better grasp on the internal representation of these concepts, and how steering them at different layers changes the level of abstraction you're nudging, which is really cool! I didn't think to consider the model has an internal representation of digits like that.

Another way I could have approached the problem is I could've had Qwen do math how people do math: explicitly work out the ones digit first, then the tens, then the hundreds, manually carrying the one. That would have probably caused fewer errors, but that's probably not the format people want to interface with their LLMs. "Mental" math, with no COT is a useful thing to characterize as well, as evidenced by [METR's study of an internal Anthropic model, Model 7.](https://x.com/RyanGreenblatt/status/2135506015869432280/photo/1) I obviously don't claim my work is at that level, but it's good motivation of studying this stuff, even at modest sizes and problem scopes. I don't have a great theory of how to fix this stuff at a systemic level, but I did find a lever that fixes many of the mistakes from a specific class of mistake.

In conclusion, the probe is very honest. In later layers it sees "Is the true leading digit 1 or not", which maps directly to what we trained it on. In earlier layers the logistic regression score more closely correlates with the magnitude of the true sum, which reflects in what happens when you steer it. It turns out the raw magnitude of the true sum is a decent[^4] proxy for whether the sum will be $\geq 100$, in this context. Can we use the correct answers to fix the incorrect answers? Yes, but mostly when they're incorrect for the reason the probe knows about. In earlier layers, the probe knows more about the general magnitude, while in later layers, the probe explicitly knows the three digit-ness of the result, which is demonstrated by the result of steering using those coefficients.

## Contributions

†In the interest of keeping this intellectually honest, I'm going to go through which parts were mine and which were Claudes' (Opus 5.5 and 5.6). I wrote the entirety of the writeup, designed the project, and wrote all the initial scripts for data generation, because a big goal of this project was to get my feet wet with interpretability work. Once I was comfortable with the munging and wrangling, I delegated Claude to write the sweeps, optimize the batching, and formatted the data into tables and plots that I specified (specifically the $\alpha$ thresholding was Opus 5.6, after I gave it the spec). Claude reviewed drafts of the writeup, and suggested line-level edits, but ultimately these are all my words (oh god am I speaking Claudish now?) Importantly, Claude also proposed the second class of error aside from the missed carry, as I noted in the writeup. Also I'm writing this up in Obsidian, but ultimately Claude will port this over to the web version, alongside the interactive plots.

## Appendix

### Are the steering vectors related layer-to-layer?

**Figure 16** shows the pairwise cosine similarity between layers.

> Figure description (by Claude): Heatmap of cosine similarity between probes for layers 14 to 22. Neighboring layers overlap (0.56 to 0.88 for most), but layers 15 and 16 only 0.18, and layers 16 and 20 only 0.15.

Data: cosine similarity:

| Layer | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 14 | 1.00 | 0.56 | 0.14 | 0.07 | 0.09 | 0.06 | 0.03 | 0.05 | 0.05 |
| 15 | 0.56 | 1.00 | 0.18 | 0.16 | 0.11 | 0.08 | 0.05 | 0.05 | 0.02 |
| 16 | 0.14 | 0.18 | 1.00 | 0.69 | 0.50 | 0.32 | 0.15 | 0.09 | 0.06 |
| 17 | 0.07 | 0.16 | 0.69 | 1.00 | 0.70 | 0.47 | 0.23 | 0.16 | 0.14 |
| 18 | 0.09 | 0.11 | 0.50 | 0.70 | 1.00 | 0.66 | 0.36 | 0.22 | 0.21 |
| 19 | 0.06 | 0.08 | 0.32 | 0.47 | 0.66 | 1.00 | 0.58 | 0.31 | 0.30 |
| 20 | 0.03 | 0.05 | 0.15 | 0.23 | 0.36 | 0.58 | 1.00 | 0.64 | 0.58 |
| 21 | 0.05 | 0.05 | 0.09 | 0.16 | 0.22 | 0.31 | 0.64 | 1.00 | 0.88 |
| 22 | 0.05 | 0.02 | 0.06 | 0.14 | 0.21 | 0.30 | 0.58 | 0.88 | 1.00 |

Data: angle in degrees:

| Layer | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 14 | 0.0 | 55.6 | 82.1 | 85.8 | 84.8 | 86.7 | 88.5 | 87.3 | 87.2 |
| 15 | 55.6 | 0.0 | 79.9 | 80.6 | 83.8 | 85.7 | 87.1 | 87.3 | 88.9 |
| 16 | 82.1 | 79.9 | 0.0 | 46.4 | 60.1 | 71.0 | 81.2 | 84.8 | 86.7 |
| 17 | 85.8 | 80.6 | 46.4 | 0.0 | 45.7 | 61.7 | 76.5 | 81.0 | 81.9 |
| 18 | 84.8 | 83.8 | 60.1 | 45.7 | 0.0 | 48.5 | 69.0 | 77.2 | 77.7 |
| 19 | 86.7 | 85.7 | 71.0 | 61.7 | 48.5 | 0.0 | 54.8 | 71.9 | 72.7 |
| 20 | 88.5 | 87.1 | 81.2 | 76.5 | 69.0 | 54.8 | 0.0 | 49.9 | 54.8 |
| 21 | 87.3 | 87.3 | 84.8 | 81.0 | 77.2 | 71.9 | 49.9 | 0.0 | 28.3 |
| 22 | 87.2 | 88.9 | 86.7 | 81.9 | 77.7 | 72.7 | 54.8 | 28.3 | 0.0 |

I was also curious about how steering vectors changed between layers. In $R^{896}$, most vectors are close to orthogonal to each other, but adjacent layers tend to have moderate overlap, which is *extremely*[^5] unlikely to happen by chance, unless they share information. The overlap decays quickly across layers, though.

[^1]: Qwen2.5 and Qwen2.0 both tokenize digits individually
[^2]: The classes are imbalanced, such that 60% of the inputs result in a sum ≥ 100. Error bars are calculated via Wilson score interval
[^3]: For all the math sticklers, yes, this is assuming the residual and the coefficient both use a fixed euclidean length. Is that the correct assumption? Find out next time!
[^4]: By decent I mean mathematically exact, since increasing a 2 digit number eventually makes it a 3 digit number
[^5]: For a distribution of randomly generated vectors, the p value of layer 14 and 15's angle is approximately $3.2 \times 10^{-75}$. Obviously that assumption isn't correct.
