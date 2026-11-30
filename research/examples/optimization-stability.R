# E3 302 · 损失地形与优化稳定性
# 运行方式：Rscript --vanilla examples/optimization-stability.R
# 仅需 base R。下面三个实验均给定确定性目标和初值，没有随机采样。
cat(R.version.string, "\n")

# 1. 比较同一二次目标的三种步长。先预测每一步的符号和缩放倍数。
quadratic_path <- function(curvature, rate, initial, steps) {
  path <- numeric(steps + 1L)
  path[1] <- initial
  for (step in seq_len(steps)) {
    path[step + 1L] <- path[step] - rate * curvature * path[step]
  }
  path
}
curvature <- 4
rates <- c(0.4, 0.5, 0.6)
for (rate in rates) {
  path <- quadratic_path(curvature, rate, initial = 1, steps = 4L)
  expected <- (1 - rate * curvature) ^ (0:4)
  stopifnot(isTRUE(all.equal(path, expected)))
  cat(sprintf("\n步长 %.1f，迭代 0 至 4 的参数：", rate))
  cat(sprintf("%.4f", path), sep = " ")
  cat("\n")
}

# 2. 对所有正比例缩放 (a,b)=(c,1/c)，模型预测 f(x)=abx 等于 x。
# 在 (x,y)=(1,1) 上训练，训练目标为 (ab-1)^2/2。
scale_factors <- c(1, 2, 10)
probe_x <- c(-2, -0.5, 0, 0.5, 2)
scale_results <- lapply(scale_factors, function(scale) {
  a <- scale
  b <- 1 / scale
  error <- a * b - 1
  hessian <- matrix(c(b^2, 2 * a * b - 1, 2 * a * b - 1, a^2), 2)
  sharpness <- max(eigen(hessian, symmetric = TRUE, only.values = TRUE)$values)
  pred_diff <- max(abs(a * b * probe_x - probe_x))
  stopifnot(pred_diff < 1e-12, isTRUE(all.equal(sharpness, a^2 + b^2)))
  data.frame(scale, training_loss = error^2 / 2, max_prediction_diff = pred_diff,
             max_eigenvalue = sharpness)
})
cat("\n换坐标后的预测与最大特征值\n")
print(do.call(rbind, scale_results), row.names = FALSE)

# 3. 局部曲率随位置变化。比较初始横向扰动和精确处于 x=0 的轨迹。
# L(x,y)=(xy)^2/2 + k(y-target)^2/2；从旧坐标同时计算新坐标。
coupled_path <- function(x_initial, y_initial, rate, k, target, steps) {
  x <- x_initial
  y <- y_initial
  history <- vector("list", steps + 1L)
  for (step in 0:steps) {
    hessian <- matrix(c(y^2, 2*x*y, 2*x*y, x^2 + k), 2)
    max_eigenvalue <- max(eigen(hessian, symmetric = TRUE, only.values = TRUE)$values)
    history[[step + 1L]] <- data.frame(
      step, x, y, max_eigenvalue, loss = ((x*y)^2 + k*(y - target)^2)/2
    )
    gradient_x <- x*y^2
    gradient_y <- y*x^2 + k*(y - target)
    x <- x - rate*gradient_x
    y <- y - rate*gradient_y
  }
  do.call(rbind, history)
}
rate <- 0.5
with_perturbation <- coupled_path(0.08, 1.9, rate, k = 0.04, target = 3, steps = 24L)
without_perturbation <- coupled_path(0, 1.9, rate, k = 0.04, target = 3, steps = 24L)
cat("\n含横向扰动的轨迹，稳定阈值参考值为", 2/rate, "\n")
print(with_perturbation[with_perturbation$step %in% c(0, 9, 14, 19, 24), ],
      row.names = FALSE, digits = 6)
cat("\n零扰动对照，第 24 步\n")
print(tail(without_perturbation, 1L), row.names = FALSE, digits = 6)
stopifnot(
  with_perturbation$max_eigenvalue[15] > 2/rate,
  tail(with_perturbation$max_eigenvalue, 1L) < 2/rate,
  all(without_perturbation$x == 0),
  tail(without_perturbation$max_eigenvalue, 1L) > 2/rate,
  all(diff(without_perturbation$loss) < 0),
  any(diff(with_perturbation$loss) > 0)
)
